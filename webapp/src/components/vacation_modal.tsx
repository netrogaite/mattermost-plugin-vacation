import React, {useCallback, useEffect, useState} from 'react';
import {FormattedMessage, useIntl} from 'react-intl';

import manifest from '../manifest';

function weekFromTodayISO(): string {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
}

type MattermostWindow = Window & {
    ReactBootstrap: {
        Modal: any;
        Button: any;
    };
};

type VacationRecord = {
    enabled: boolean;
    until: string;
    message: string;
    sync_custom_status: boolean;
};

type Props = {
    onClose: () => void;
};

function getRB(): MattermostWindow['ReactBootstrap'] {
    return (window as unknown as MattermostWindow).ReactBootstrap;
}

export default function VacationModal(props: Props): React.ReactElement {
    const {onClose} = props;
    const intl = useIntl();

    const [enabled, setEnabled] = useState(false);
    const [until, setUntil] = useState('');
    const [message, setMessage] = useState('');
    const [syncCustomStatus, setSyncCustomStatus] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const pluginURL = `${window.location.origin}/plugins/${manifest.id}/api/v1/vacation`;

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(pluginURL, {
                method: 'GET',
                credentials: 'include',
                headers: {'X-Requested-With': 'XMLHttpRequest'},
            });
            if (!res.ok) {
                setError(intl.formatMessage({id: 'vacation.modal.error_load', defaultMessage: 'Could not load your vacation settings.'}));
                return;
            }
            const data: VacationRecord = await res.json();
            setEnabled(Boolean(data.enabled));
            setUntil(data.until || (data.enabled ? weekFromTodayISO() : ''));
            setMessage(data.message || '');
            setSyncCustomStatus(data.sync_custom_status !== false);
        } catch {
            setError(intl.formatMessage({id: 'vacation.modal.error_load', defaultMessage: 'Could not load your vacation settings.'}));
        } finally {
            setLoading(false);
        }
    }, [intl, pluginURL]);

    useEffect(() => {
        load();
    }, [load]);

    const save = async () => {
        setSaving(true);
        setError(null);
        const body: VacationRecord = {
            enabled,
            until: enabled ? until : '',
            message: enabled ? message : '',
            sync_custom_status: enabled && syncCustomStatus,
        };
        try {
            const res = await fetch(pluginURL, {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(body),
            });
            if (!res.ok) {
                const errBody = await res.json().catch(() => ({})) as {error?: string};
                setError(errBody.error || intl.formatMessage({id: 'vacation.modal.error_save', defaultMessage: 'Could not save. Check the date and try again.'}));
                return;
            }
            onClose();
        } catch {
            setError(intl.formatMessage({id: 'vacation.modal.error_save', defaultMessage: 'Could not save. Check the date and try again.'}));
        } finally {
            setSaving(false);
        }
    };

    const RB = getRB();
    const {Modal, Button} = RB;

    return (
        <Modal
            show={true}
            onHide={onClose}
            dialogClassName='vacation-plugin-modal'
            enforceFocus={true}
            keyboard={true}
            restoreFocus={true}
        >
            <Modal.Header closeButton={true}>
                <Modal.Title>
                    <FormattedMessage
                        id='vacation.modal.title'
                        defaultMessage='Vacation'
                    />
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p className='text-muted'>
                    <FormattedMessage
                        id='vacation.modal.description'
                        defaultMessage='Let teammates know you are away. When enabled, your dates are stored by this plugin.'
                    />
                </p>
                {error && (
                    <div
                        className='alert alert-danger'
                        role='alert'
                    >
                        {error}
                    </div>
                )}
                {loading ? (
                    <FormattedMessage
                        id='vacation.modal.loading'
                        defaultMessage='Loading…'
                    />
                ) : (
                    <div>
                        <div className='form-group mb-3'>
                            <label className='checkbox'>
                                <input
                                    id='vacation-enabled-switch'
                                    type='checkbox'
                                    checked={enabled}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                        const on = e.target.checked;
                                        setEnabled(on);
                                        if (on && !until) {
                                            setUntil(weekFromTodayISO());
                                        }
                                    }}
                                />
                                <span>{intl.formatMessage({id: 'vacation.modal.enabled', defaultMessage: 'Vacation mode on'})}</span>
                            </label>
                        </div>
                        {enabled && (
                            <>
                                <div className='form-group mb-3'>
                                    <label
                                        htmlFor='vacation-until'
                                        className='control-label'
                                    >
                                        <FormattedMessage
                                            id='vacation.modal.until'
                                            defaultMessage='Back on (date)'
                                        />
                                    </label>
                                    <input
                                        id='vacation-until'
                                        className='form-control'
                                        type='date'
                                        value={until}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUntil(e.target.value)}
                                        required={true}
                                    />
                                </div>
                                <div className='form-group mb-3'>
                                    <label
                                        htmlFor='vacation-message'
                                        className='control-label'
                                    >
                                        <FormattedMessage
                                            id='vacation.modal.message'
                                            defaultMessage='Short message'
                                        />
                                    </label>
                                    <input
                                        id='vacation-message'
                                        className='form-control'
                                        type='text'
                                        value={message}
                                        placeholder={intl.formatMessage({
                                            id: 'vacation.modal.message.placeholder',
                                            defaultMessage: 'e.g. On vacation',
                                        })}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMessage(e.target.value)}
                                    />
                                </div>
                                <div className='form-group mb-0'>
                                    <label className='checkbox'>
                                        <input
                                            id='vacation-sync-custom-status'
                                            type='checkbox'
                                            checked={syncCustomStatus}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSyncCustomStatus(e.target.checked)}
                                        />
                                        <span>{intl.formatMessage({
                                            id: 'vacation.modal.sync_custom_status',
                                            defaultMessage: 'Also set my Mattermost custom status (palm tree emoji)',
                                        })}</span>
                                    </label>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button
                    variant='secondary'
                    onClick={onClose}
                    disabled={saving}
                >
                    <FormattedMessage
                        id='vacation.modal.cancel'
                        defaultMessage='Cancel'
                    />
                </Button>
                <Button
                    variant='primary'
                    onClick={save}
                    disabled={loading || saving}
                >
                    {saving ? (
                        <FormattedMessage
                            id='vacation.modal.saving'
                            defaultMessage='Saving…'
                        />
                    ) : (
                        <FormattedMessage
                            id='vacation.modal.save'
                            defaultMessage='Save'
                        />
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
