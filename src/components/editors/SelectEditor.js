// components/editors/SelectEditor.js
// One enum prop -> a labelled Dropdown with the real union values as options.
import { Dropdown } from 'flet-box';

export const SelectEditor = ({ label, options, value, onChange }) => Dropdown({
    label: label,
    options: options,
    value: value,
    onChange: onChange,
    width: 120,
    height: 40,
    alignSelf: 'center',
    borderRadius: 8
});
