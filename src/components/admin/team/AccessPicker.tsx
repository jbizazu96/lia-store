import {ADMIN_AREA_SECTIONS, accessEverywhere, samePermissions, withAccess, type AreaAccess} from "@/utils/adminTeam";
import type {AdminPermissions} from "@/types/adminAccess";

const LEVELS: {value: AreaAccess; label: string}[] = [{value: "none", label: "None"}, {value: "read", label: "View"}, {value: "write", label: "Edit"}];

function LevelChoice({id, label, value, canEdit = true, onChange}: {id: string; label: string; value: AreaAccess | null; canEdit?: boolean; onChange: (value: AreaAccess) => void}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex shrink-0 rounded-xl bg-slate-100 p-1">
      {LEVELS.map((level) => level.value === "write" && !canEdit ? (
        <span key={level.value} aria-hidden="true" className="w-12" />
      ) : (
        <label key={level.value} className={`relative flex h-9 w-12 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 ${value === level.value ? level.value === "none" ? "bg-white text-slate-900 shadow-sm" : "bg-orange-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
          <input type="radio" name={id} checked={value === level.value} onChange={() => onChange(level.value)} className="absolute inset-0 cursor-pointer opacity-0" />
          {level.label}
        </label>
      ))}
    </div>
  );
}

/** What a staff admin can open, area by area, in the same order as the menu. */
export function AccessPicker({value, onChange}: {value: AdminPermissions; onChange: (value: AdminPermissions) => void}) {
  const everywhere = LEVELS.find((level) => samePermissions(value, accessEverywhere(level.value)))?.value ?? null;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 sm:px-4">
        <span className="min-w-0 text-sm font-semibold text-slate-900">All areas</span>
        <LevelChoice id="access-all" label="All areas" value={everywhere} onChange={(level) => onChange(accessEverywhere(level))} />
      </div>
      {ADMIN_AREA_SECTIONS.map(({section, areas}) => (
        <div key={section} className="mt-5">
          <h4 className="text-sm font-medium text-slate-500">{section}</h4>
          <ul className="mt-1 divide-y divide-slate-100">
            {areas.map(({permission, name, canEdit}) => {
              const access = value[permission] ?? "none";
              return (
                <li key={permission} className="flex items-center justify-between gap-3 py-2.5 sm:px-4">
                  <span className="min-w-0 text-sm font-medium text-slate-900">{name}</span>
                  <LevelChoice id={`access-${permission}`} label={name} canEdit={canEdit} value={access === "write" && !canEdit ? "read" : access} onChange={(level) => onChange(withAccess(value, permission, level))} />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
