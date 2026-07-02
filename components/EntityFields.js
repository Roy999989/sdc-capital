import { useEffect } from "react";
import { Field } from "./ui";

export default function EntityFields({ structure, level, setLevel, cvId, setCvId, entityId, setEntityId, prefix }) {
  const currentCv = structure.cvs.find((c) => c.id === cvId) || structure.cvs[0];
  const outlets = currentCv?.outlets || [];

  useEffect(() => {
    if (level === "outlet" && outlets.length && !outlets.find((o) => o.id === entityId)) {
      setEntityId(outlets[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cvId, level]);

  return (
    <>
      <Field label={`${prefix} Level`}>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="input">
          <option value="holding">Holding</option>
          <option value="cv">CV</option>
          <option value="outlet">Outlet</option>
        </select>
      </Field>
      {level !== "holding" && (
        <Field label={`${prefix} CV / Brand`}>
          <select value={cvId} onChange={(e) => setCvId(e.target.value)} className="input">
            {structure.cvs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
      )}
      {level === "outlet" && (
        <Field label={`${prefix} Outlet`}>
          <select value={entityId} onChange={(e) => setEntityId(e.target.value)} className="input">
            {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
      )}
    </>
  );
}
