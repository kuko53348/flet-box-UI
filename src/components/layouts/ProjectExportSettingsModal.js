import { Button, Column, Input, Modal, Row, SnackBar, Text, colors, useState } from 'flet-box';
import { t } from '../../database/i18n.js';
import { updateProjectExportSettings } from '../../database/projects/index.js';

let modal = null;
let editingProject = null;
let fields = null;

const build = () => {
    const settings = editingProject?.exportSettings || {};
    fields = Object.fromEntries([
        ['appName', useState('export.appName.' + editingProject.id, settings.appName || editingProject.name || '')],
        ['developer', useState('export.developer.' + editingProject.id, settings.developer || '')],
        ['domain', useState('export.domain.' + editingProject.id, settings.domain || '')],
        ['repositoryOwner', useState('export.repositoryOwner.' + editingProject.id, settings.repositoryOwner || settings.repository?.split('/')[0] || '')],
        ['repositoryName', useState('export.repositoryName.' + editingProject.id, settings.repositoryName || settings.repository?.split('/')[1] || '')],
        ['version', useState('export.version.' + editingProject.id, settings.version || '1.0.0')]
    ]);
    const field = (key, label, placeholder, icon) => {
        return Input({
            label: String(label),
            placeholder: String(placeholder),
            iconLeft: icon,
            value: fields[key].valueOf(),
            fullWidth: true,
            onChange: (value) => fields[key][1](String(value || ''))
        });
    };
    return Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Text({
                text: t('exIntro'),
                size: 14,
                color: colors.textSecondary
            }),
            field('appName', t('exAppName'), t('exMyApp'), 'apps'),
            field('developer', t('exDeveloper'), t('exDevPlaceholder'), 'person'),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: [
                    field('domain', t('exDomain'), 'https://midominio.com', 'language')
                ]
            }),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: [
                    field('repositoryOwner', t('exGithubUser'), 'miusuario', 'person'),
                    field('repositoryName', t('exOtaRepo'), 'mi-aplicacion', 'code')
                ]
            }),
            field('version', t('exVersion'), '1.0.0', 'sell'),
            Text({
                text: t('exHint'),
                size: 14,
                color: colors.textSecondary
            }),
            Row({
                justifyContent: 'flex-end',
                children: [Button({
                    text: t('exSave'),
                    iconLeft: 'check',
                    bgColor: colors.primary,
                    color: colors.onPrimary,
                    onPress: () => {
                        const next = Object.fromEntries(Object.entries(fields)
                            .map(([key, hook]) => [key, String(hook.valueOf() || '').trim()]));
                        next.repository = next.repositoryOwner && next.repositoryName
                            ? next.repositoryOwner + '/' + next.repositoryName
                            : '';
                        if (!next.appName || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(next.version)) {
                            SnackBar({ message: t('exNameVersionError'), type: 'error' }).show();
                            return;
                        }
                        if (Boolean(next.repositoryOwner) !== Boolean(next.repositoryName) ||
                            (next.repository && !/^[\w.-]+\/[\w.-]+$/.test(next.repository))) {
                            SnackBar({ message: t('exRepoError'), type: 'error' }).show();
                            return;
                        }
                        if (!updateProjectExportSettings(editingProject.id, next)) {
                            SnackBar({ message: t('exSaveError'), type: 'error' }).show();
                            return;
                        }
                        modal?.close();
                        SnackBar({ message: t('exSaved'), type: 'success' }).show();
                    }
                })]
            })
        ]
    });
};

export const openProjectExportSettings = (project) => {
    editingProject = project;
    if (!modal) {
        modal = Modal({
            title: t('exTitle'),
            content: build(),
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 540,
            borderRadius: 16
        });
    } else modal.updateContent(build());
    modal.open();
    return modal;
};
