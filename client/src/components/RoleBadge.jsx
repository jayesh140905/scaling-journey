import { roleBadgeClass } from "../utils/permissions";

export default function RoleBadge({ role, label }) {
    if (!role) return null;
    const text = label || role.replace(/_/g, " ");
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border capitalize ${roleBadgeClass(role)}`}
        >
            {text}
        </span>
    );
}
