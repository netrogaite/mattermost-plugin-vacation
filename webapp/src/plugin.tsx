import React from 'react';
import {FormattedMessage} from 'react-intl';

import type {ProductScope} from '@mattermost/types/products';

import type {PluginRegistry} from 'types/mattermost-webapp';

import VacationModalRoot, {guardVacationMessage, openVacationSettingsModal} from './components/vacation_modal_root';
import de from './i18n/de.json';
import en from './i18n/en.json';
import es from './i18n/es.json';
import ptBR from './i18n/pt-BR.json';
import ru from './i18n/ru.json';
import manifest from './manifest';

const translations: Record<string, Record<string, string>> = {
    en,
    de,
    es,
    pt: ptBR,
    'pt-BR': ptBR,
    ru,
    'en-US': en,
    'en-AU': en,
};

function getTranslationsForLocale(locale: string): Record<string, string> {
    const key = (locale || 'en').replace('_', '-');
    return translations[key] || translations[key.split('-')[0]] || en;
}

type RegistryExtras = PluginRegistry & {
    registerProductHeaderButtonAction?: (
        icon: React.ReactNode,
        action: () => void,
        tooltipText?: React.ReactNode
    ) => string;
};

const palmIcon = (
    <span
        aria-hidden={true}
        className='vacation-plugin-appbar-icon'
    >
        {'\u{1F334}'}
    </span>
);

export default class Plugin {
    public initialize(registry: PluginRegistry): void {
        registry.registerTranslations(getTranslationsForLocale);
        registry.registerRootComponent(VacationModalRoot);
        registry.registerMessageWillBePostedHook(guardVacationMessage);

        const open = () => openVacationSettingsModal();

        const reg = registry as RegistryExtras;
        if (typeof reg.registerProductHeaderButtonAction === 'function') {
            reg.registerProductHeaderButtonAction(
                palmIcon,
                open,
                <FormattedMessage
                    id='vacation.app_bar.tooltip'
                    defaultMessage='Vacation'
                />,
            );
            return;
        }

        const iconUrl = `${window.location.origin}/plugins/${manifest.id}/public/palm-tree.svg`;
        registry.registerAppBarComponent({
            iconUrl,
            action: open,
            tooltipText: (
                <FormattedMessage
                    id='vacation.app_bar.tooltip'
                    defaultMessage='Vacation'
                />
            ),
            supportedProductIds: null as unknown as ProductScope,
        });
    }
}
