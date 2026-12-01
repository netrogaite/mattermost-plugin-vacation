package main

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gorilla/mux"
	"github.com/mattermost/mattermost/server/public/model"
	"github.com/mattermost/mattermost/server/public/pluginapi"
	"github.com/pkg/errors"
)

const vacationKVKeyPrefix = "vac_v1_"

// VacationRecord is persisted per user in plugin KV storage.
type VacationRecord struct {
	Enabled          bool   `json:"enabled"`
	Until            string `json:"until"` // YYYY-MM-DD
	Message          string `json:"message"`
	SyncCustomStatus bool   `json:"sync_custom_status"`
}

func vacationKVKey(userID string) string {
	return vacationKVKeyPrefix + userID
}

func (p *Plugin) readVacationRecord(userID string) (VacationRecord, error) {
	var rec VacationRecord
	if err := p.client.KV.Get(vacationKVKey(userID), &rec); err != nil {
		return VacationRecord{}, errors.Wrap(err, "kv get vacation")
	}
	// Mattermost's plugin hook API does not currently expose custom-status
	// removal events. Reconcile when the vacation record is next read so
	// clearing the linked palm-tree status also turns vacation mode off.
	if rec.Enabled && rec.SyncCustomStatus {
		if user, appErr := p.API.GetUser(userID); appErr == nil && user != nil {
			status := user.GetCustomStatus()
			if status == nil || status.Emoji != "palm_tree" {
				rec.Enabled = false
				rec.SyncCustomStatus = false
				if _, err := p.client.KV.Set(vacationKVKey(userID), rec); err != nil {
					return VacationRecord{}, errors.Wrap(err, "kv set vacation after custom status removal")
				}
			}
		}
	}
	p.normalizeExpiredVacation(userID, &rec)
	return rec, nil
}

func (p *Plugin) normalizeExpiredVacation(userID string, rec *VacationRecord) {
	if !rec.Enabled || rec.Until == "" {
		return
	}
	untilDay, err := time.Parse("2006-01-02", rec.Until)
	if err != nil {
		return
	}
	if untilDay.Before(truncateToUTCDate(time.Now())) {
		rec.Enabled = false
		_ = p.removeCustomStatusIfNeeded(userID, rec)
		rec.SyncCustomStatus = false
		_, _ = p.client.KV.Set(vacationKVKey(userID), rec)
	}
}

func truncateToUTCDate(t time.Time) time.Time {
	y, m, d := t.UTC().Date()
	return time.Date(y, m, d, 0, 0, 0, 0, time.UTC)
}

func (p *Plugin) writeVacationRecord(userID string, prev, next VacationRecord) error {
	if err := p.applyCustomStatus(userID, prev, next); err != nil {
		p.API.LogWarn("vacation custom status update failed", "user_id", userID, "err", err.Error())
	}

	var opts []pluginapi.KVSetOption
	if next.Enabled && next.Until != "" {
		untilEnd, err := vacationUntilEndUTC(next.Until)
		if err == nil {
			ttl := time.Until(untilEnd.Add(48 * time.Hour))
			if ttl > 0 {
				opts = append(opts, pluginapi.SetExpiry(ttl))
			}
		}
	}

	if _, err := p.client.KV.Set(vacationKVKey(userID), next, opts...); err != nil {
		return errors.Wrap(err, "kv set vacation")
	}
	return nil
}

func vacationUntilEndUTC(untilYYYYMMDD string) (time.Time, error) {
	d, err := time.Parse("2006-01-02", untilYYYYMMDD)
	if err != nil {
		return time.Time{}, err
	}
	y, m, day := d.UTC().Date()
	return time.Date(y, m, day, 23, 59, 59, 0, time.UTC), nil
}

func (p *Plugin) applyCustomStatus(userID string, prev, next VacationRecord) error {
	turningOff := prev.SyncCustomStatus && (!next.Enabled || !next.SyncCustomStatus)
	if turningOff {
		if appErr := p.API.RemoveUserCustomStatus(userID); appErr != nil {
			return errors.Wrap(appErr, "remove custom status")
		}
	}

	if !next.Enabled || !next.SyncCustomStatus {
		return nil
	}

	untilEnd, err := vacationUntilEndUTC(next.Until)
	if err != nil {
		return errors.Wrap(err, "parse until")
	}

	text := next.Message
	if text == "" {
		text = "On vacation"
	}
	runes := []rune(text)
	if len(runes) > model.CustomStatusTextMaxRunes {
		text = string(runes[:model.CustomStatusTextMaxRunes])
	}

	cs := &model.CustomStatus{
		Emoji:     "palm_tree",
		Text:      text,
		Duration:  "date_and_time",
		ExpiresAt: untilEnd,
	}
	cs.PreSave()
	if !cs.AreDurationAndExpirationTimeValid() {
		return errors.New("invalid custom status duration")
	}
	if appErr := p.API.UpdateUserCustomStatus(userID, cs); appErr != nil {
		return errors.Wrap(appErr, "update custom status")
	}
	return nil
}

func (p *Plugin) removeCustomStatusIfNeeded(userID string, rec *VacationRecord) error {
	if !rec.SyncCustomStatus {
		return nil
	}
	if appErr := p.API.RemoveUserCustomStatus(userID); appErr != nil {
		return errors.Wrap(appErr, "remove custom status")
	}
	return nil
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func (p *Plugin) handleGetVacation(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-ID")
	rec, err := p.readVacationRecord(userID)
	if err != nil {
		p.API.LogError("vacation get failed", "error", err.Error())
		writeJSONError(w, http.StatusInternalServerError, "failed to load vacation state")
		return
	}
	writeJSON(w, http.StatusOK, rec)
}

// handleGetUserVacation returns only the active vacation details needed by a
// teammate opening a direct message. The caller's Mattermost identity is
// checked by the router middleware.
func (p *Plugin) handleGetUserVacation(w http.ResponseWriter, r *http.Request) {
	userID := mux.Vars(r)["userID"]
	channelID := r.URL.Query().Get("channel_id")
	requesterID := r.Header.Get("Mattermost-User-ID")
	if userID == "" || channelID == "" {
		writeJSONError(w, http.StatusBadRequest, "user ID and channel ID are required")
		return
	}

	channel, appErr := p.API.GetChannel(channelID)
	if appErr != nil || channel == nil || channel.Type != model.ChannelTypeDirect {
		writeJSONError(w, http.StatusForbidden, "vacation details are only available in a direct message")
		return
	}
	for _, memberID := range []string{requesterID, userID} {
		if _, memberErr := p.API.GetChannelMember(channelID, memberID); memberErr != nil {
			writeJSONError(w, http.StatusForbidden, "user is not a member of this direct message")
			return
		}
	}

	rec, err := p.readVacationRecord(userID)
	if err != nil {
		p.API.LogError("vacation lookup failed", "user_id", userID, "error", err.Error())
		writeJSONError(w, http.StatusInternalServerError, "failed to load vacation state")
		return
	}

	if !rec.Enabled {
		writeJSON(w, http.StatusOK, VacationRecord{})
		return
	}
	writeJSON(w, http.StatusOK, rec)
}

type vacationPutPayload struct {
	VacationRecord
}

func (p *Plugin) handlePutVacation(w http.ResponseWriter, r *http.Request) {
	userID := r.Header.Get("Mattermost-User-ID")

	var body vacationPutPayload
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}

	if err := validateVacationPayload(&body.VacationRecord); err != nil {
		writeJSONError(w, http.StatusBadRequest, err.Error())
		return
	}

	prev, err := p.readVacationRecord(userID)
	if err != nil {
		p.API.LogError("vacation read before save failed", "error", err.Error())
		writeJSONError(w, http.StatusInternalServerError, "failed to load vacation state")
		return
	}

	next := body.VacationRecord
	if err := p.writeVacationRecord(userID, prev, next); err != nil {
		p.API.LogError("vacation save failed", "error", err.Error())
		writeJSONError(w, http.StatusInternalServerError, "failed to save vacation state")
		return
	}

	writeJSON(w, http.StatusOK, next)
}

func validateVacationPayload(v *VacationRecord) error {
	if !v.Enabled {
		return nil
	}
	if v.Until == "" {
		return errors.New("until is required when vacation is enabled")
	}
	untilDay, err := time.Parse("2006-01-02", v.Until)
	if err != nil {
		return errors.New("until must be a date in YYYY-MM-DD format")
	}
	if truncateToUTCDate(untilDay).Before(truncateToUTCDate(time.Now())) {
		return errors.New("until must be today or a future date")
	}
	if len(v.Message) > 2000 {
		return errors.New("message is too long")
	}
	return nil
}
