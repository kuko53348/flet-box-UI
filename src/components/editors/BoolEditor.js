// components/editors/BoolEditor.js
// One boolean prop -> a labelled Switch.
import { Switch } from 'flet-box';

export const BoolEditor = ({ label, value, onChange }) => Switch({
    label: label,
    value: !!value,
    onPress: onChange,
    fullWidth: true,
    maxWidth: 200,
    height: 40
});
