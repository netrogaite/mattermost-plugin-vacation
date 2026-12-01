import React, {useEffect, useRef, useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';
import {useSelector} from 'react-redux';

import type {Channel} from '@mattermost/types/channels';
import type {Post} from '@mattermost/types/posts';
import type {GlobalState} from '@mattermost/types/store';

import {getCurrentChannel, getDirectTeammate} from 'mattermost-redux/selectors/entities/channels';

import VacationModal from './vacation_modal';
import './vacation_warning_modal.scss';

import manifest from '../manifest';

type VacationRecord = {
    enabled: boolean;
    until: string;
    message: string;
    sync_custom_status: boolean;
};

type VacationWarning = {
    channelId: string;
    displayName: string;
    record: VacationRecord;
};

const activeVacationChannels = new Set<string>();
const confirmedVacationChannels = new Set<string>();
const vacationChecks = new Map<string, Promise<VacationRecord | null>>();
const activeVacationWarnings = new Map<string, VacationWarning>();
let openVacationModalImpl: () => void = () => {};
let reopenVacationWarningImpl: (channelId: string) => void = () => {};

export function openVacationSettingsModal(): void {
    openVacationModalImpl();
}

export function guardVacationMessage(post: Post): {post: Post} | {error: {message: string}} | Promise<{post: Post} | {error: {message: string}}> {
    const channelId = post.channel_id;
    const check = vacationChecks.get(channelId);
    if (check) {
        return check.then((record) => {
            if (record?.enabled && !confirmedVacationChannels.has(channelId)) {
                reopenVacationWarningImpl(channelId);
                return {error: {message: 'Please acknowledge the vacation notice before sending a direct message.'}};
            }
            return {post};
        });
    }

    if (activeVacationChannels.has(channelId) && !confirmedVacationChannels.has(channelId)) {
        reopenVacationWarningImpl(channelId);
        return {error: {message: 'Please acknowledge the vacation notice before sending a direct message.'}};
    }
    return {post};
}

function VacationWarningModal(props: {warning: VacationWarning; onConfirm: () => void; onDismiss: () => void}): React.ReactElement {
    const {warning, onConfirm, onDismiss} = props;
    const intl = useIntl();
    const [acknowledged, setAcknowledged] = useState(false);
    const {Modal, Button} = getRB();
    const until = warning.record.until ? new Date(`${warning.record.until}T00:00:00`) : null;
    const untilLabel = until && !Number.isNaN(until.getTime()) ? new Intl.DateTimeFormat(intl.locale, {dateStyle: 'long'}).format(until) : warning.record.until;

    return (
        <Modal
            show={true}
            onHide={onDismiss}
            backdrop={true}
            keyboard={true}
            dialogClassName='vacation-plugin-warning-modal'
        >
            <Modal.Header closeButton={true}>
                <Modal.Title>
                    <FormattedMessage
                        id='vacation.warning.title'
                        defaultMessage='{name} is on vacation'
                        values={{name: warning.displayName}}
                    />
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>
                    <FormattedMessage
                        id='vacation.warning.description'
                        defaultMessage='{name} is away and may not see your message until returning.'
                        values={{name: warning.displayName}}
                    />
                </p>
                {untilLabel && (
                    <p>
                        <strong>
                            <FormattedMessage
                                id='vacation.warning.until'
                                defaultMessage='Back on:'
                            />
                        </strong>{' '}{untilLabel}
                    </p>
                )}
                {warning.record.message && <p className='vacation-plugin-warning-message'>{warning.record.message}</p>}
                <label className='vacation-plugin-warning-acknowledgement'>
                    <input
                        type='checkbox'
                        checked={acknowledged}
                        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setAcknowledged(event.target.checked)}
                    />
                    {intl.formatMessage({
                        id: 'vacation.warning.acknowledge',
                        defaultMessage: 'I understand this person is away and this message may interrupt.',
                    })}
                </label>
            </Modal.Body>
            <Modal.Footer>
                <Button
                    variant='secondary'
                    onClick={onDismiss}
                >
                    <FormattedMessage
                        id='vacation.warning.later'
                        defaultMessage='I’ll message later'
                    />
                </Button>
                <Button
                    variant='primary'
                    onClick={onConfirm}
                    disabled={!acknowledged}
                >
                    <FormattedMessage
                        id='vacation.warning.continue'
                        defaultMessage='Send message anyway'
                    />
                </Button>
            </Modal.Footer>
            <div className='vacation-plugin-vacation-footer'>
                <div className='vacation-plugin-vacation-footer-copy'>
                    <strong>
                        <FormattedMessage
                            id='vacation.warning.footer.title'
                            defaultMessage='Give people space to recharge'
                        />
                    </strong>
                    <p>
                        <FormattedMessage
                            id='vacation.warning.footer.description'
                            defaultMessage='A little time away helps everyone come back refreshed.'
                        />
                    </p>
                </div>
                <svg
                    className='vacation-plugin-vacation-illustration'
                    viewBox='0 0 260 140'
                    aria-hidden='true'
                >
                    <circle
                        cx='191'
                        cy='44'
                        r='25'
                        fill='#FFD16A'
                    />
                    <path
                        d='M0 112 C48 95 76 120 121 103 C166 86 200 111 260 91 V140 H0Z'
                        fill='#31618C'
                    />
                    <path
                        d='M0 124 C48 107 82 134 132 115 C182 96 219 122 260 106 V140 H0Z'
                        fill='#244D79'
                    />
                    <path
                        d='M124 130 C129 99 134 71 148 43'
                        fill='none'
                        stroke='#E9C89A'
                        strokeWidth='8'
                        strokeLinecap='round'
                    />
                    <path
                        d='M147 46 C122 37 109 24 108 11 C127 14 142 27 150 41 C142 20 148 7 159 2 C166 18 162 34 153 44 C171 26 188 27 199 37 C186 49 169 52 153 49 C171 51 182 61 186 73 C169 72 157 63 149 54'
                        fill='#55D4A2'
                    />
                    <path
                        d='M204 137 C207 114 211 96 221 78'
                        fill='none'
                        stroke='#E9C89A'
                        strokeWidth='6'
                        strokeLinecap='round'
                    />
                    <path
                        d='M220 80 C202 74 194 64 194 54 C208 56 218 65 223 76 C218 61 222 51 230 48 C235 60 232 70 226 78 C239 65 250 66 258 73 C249 82 237 84 226 82 C238 84 246 91 249 100 C237 99 228 92 222 85'
                        fill='#6EE0B4'
                    />
                </svg>
            </div>
        </Modal>
    );
}

function getRB(): {Modal: any; Button: any} {
    return (window as unknown as Window & {ReactBootstrap: {Modal: any; Button: any}}).ReactBootstrap;
}

export default function VacationModalRoot(): React.ReactElement | null {
    const channel = useSelector(getCurrentChannel) as Channel | undefined;
    const teammate = useSelector((state: GlobalState) => (channel?.type === 'D' ? getDirectTeammate(state, channel.id) : undefined));
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [warning, setWarning] = useState<VacationWarning | null>(null);
    const previousChannel = useRef('');

    useEffect(() => {
        openVacationModalImpl = () => setSettingsOpen(true);
        return () => {
            openVacationModalImpl = () => {};
            reopenVacationWarningImpl = () => {};
        };
    }, []);

    useEffect(() => {
        reopenVacationWarningImpl = (channelId) => {
            const currentWarning = activeVacationWarnings.get(channelId);
            if (currentWarning) {
                setWarning(currentWarning);
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        const oldChannel = previousChannel.current;
        if (oldChannel && oldChannel !== channel?.id) {
            activeVacationChannels.delete(oldChannel);
            confirmedVacationChannels.delete(oldChannel);
            vacationChecks.delete(oldChannel);
            activeVacationWarnings.delete(oldChannel);
        }
        previousChannel.current = channel?.id || '';
        setWarning(null);

        if (channel?.type !== 'D' || !teammate?.id) {
            return () => {
                cancelled = true;
            };
        }

        const url = `${window.location.origin}/plugins/${manifest.id}/api/v1/vacation/${encodeURIComponent(teammate.id)}?channel_id=${encodeURIComponent(channel.id)}`;
        const check = fetch(url, {
            credentials: 'include',
            headers: {'X-Requested-With': 'XMLHttpRequest'},
        }).then(async (response): Promise<VacationRecord | null> => {
            if (!response.ok) {
                return null;
            }
            return response.json() as Promise<VacationRecord>;
        }).catch(() => null);

        vacationChecks.set(channel.id, check);
        check.then((record) => {
            if (cancelled) {
                return;
            }
            if (record?.enabled) {
                activeVacationChannels.add(channel.id);
                const nextWarning = {channelId: channel.id, displayName: teammate.username || teammate.first_name || 'This user', record};
                activeVacationWarnings.set(channel.id, nextWarning);
                setWarning(nextWarning);
            } else {
                activeVacationChannels.delete(channel.id);
                activeVacationWarnings.delete(channel.id);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [channel?.id, channel?.type, teammate?.id, teammate?.username, teammate?.first_name]);

    const confirm = () => {
        if (warning) {
            confirmedVacationChannels.add(warning.channelId);
            activeVacationChannels.add(warning.channelId);
            setWarning(null);
        }
    };

    const dismiss = () => setWarning(null);

    return (
        <>
            {settingsOpen && <VacationModal onClose={() => setSettingsOpen(false)}/>}
            {warning && (
                <VacationWarningModal
                    warning={warning}
                    onConfirm={confirm}
                    onDismiss={dismiss}
                />
            )}
        </>
    );
}
