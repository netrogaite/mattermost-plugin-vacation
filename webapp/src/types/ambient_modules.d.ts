// Minimal typings for libraries provided by the Mattermost webapp at runtime (webpack externals).

declare module 'react-intl' {
    import type {ReactNode} from 'react';

    export type IntlMessage = {
        id: string;
        defaultMessage?: string;
    };

    export type IntlShape = {
        locale: string;
        formatMessage: (descriptor: IntlMessage, values?: Record<string, string | number>) => string;
    };

    export function useIntl(): IntlShape;

    export const FormattedMessage: React.FC<IntlMessage & {values?: Record<string, ReactNode>}>;
}

declare module 'react-bootstrap' {
    export const Modal: any;
    export const Button: any;
    export const Form: any;
}

interface Window {
    registerPlugin: (id: string, plugin: any) => void;
}
