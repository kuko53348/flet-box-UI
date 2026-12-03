import { Button, Column, Input, Modal, Row, SnackBar, Text, colors, useState } from 'flet-box';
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
                text: 'Estas opciones se guardan con el proyecto y se aplican al exportar. El código del lienzo se organiza como pantallas y componentes FletBox.',
                size: 14,
                color: colors.textSecondary
            }),
            field('appName', 'Nombre de la aplicación', 'Mi aplicación', 'apps'),
            field('developer', 'Desarrollador', 'Nombre que aparece en el proyecto', 'person'),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: [
                    field('domain', 'Dominio', 'https://midominio.com', 'language')
                ]
            }),
            Row({
                gap: 16,
                wrap: true,
                alignItems: 'stretch',
                children: [
                    field('repositoryOwner', 'Usuario de GitHub', 'miusuario', 'person'),
                    field('repositoryName', 'Repositorio OTA', 'mi-aplicacion', 'code')
                ]
            }),
            field('version', 'Versión inicial', '1.0.0', 'sell'),
            Text({
                text: 'El repositorio configura el destino OTA de GitHub Pages. El dominio, si lo indicas, se usa como dirección de publicación.',
                size: 14,
                color: colors.textSecondary
            }),
            Row({
                justifyContent: 'flex-end',
                children: [Button({
                    text: 'Guardar configuración',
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
                            SnackBar({ message: 'Revisa el nombre y usa una versión como 1.0.0.', type: 'error' }).show();
                            return;
                        }
                        if (Boolean(next.repositoryOwner) !== Boolean(next.repositoryName) ||
                            (next.repository && !/^[\w.-]+\/[\w.-]+$/.test(next.repository))) {
                            SnackBar({ message: 'Completa el usuario de GitHub y el nombre del repositorio.', type: 'error' }).show();
                            return;
                        }
                        if (!updateProjectExportSettings(editingProject.id, next)) {
                            SnackBar({ message: 'No se pudo guardar la configuración.', type: 'error' }).show();
                            return;
                        }
                        modal?.close();
                        SnackBar({ message: 'Configuración de exportación guardada.', type: 'success' }).show();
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
            title: 'Configuración de la aplicación',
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
