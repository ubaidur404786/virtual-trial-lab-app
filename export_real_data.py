"""Export the real trial data the web app needs (run from the project folder: python web_app/export_real_data.py)."""
import json
import pandas as pd


def load(path):
    df = pd.read_csv(path, skipinitialspace=True)
    df.columns = df.columns.str.strip()
    for c in df.select_dtypes("object"):
        df[c] = df[c].str.strip()
    return df


patients, ulcers, visits = load("patients.csv"), load("ulcers.csv"), load("visits.csv")
ulc = ulcers.merge(patients[["patient_id", "treatment", "background_therapy_B"]],
                   on="patient_id", how="left", validate="many_to_one")
pain = patients["pain_vas_w12"] - patients["pain_vas_w0"]

out = {
    "ulcers": [{"pid": r.patient_id, "id": r.du_id, "mm": float(r.largest_diameter_mm), "hw": None if pd.isna(r.healing_visit_week) else float(r.healing_visit_week), "A": int(r.treatment == "A"), "B": int(r.background_therapy_B),
                "t": float(r.time_weeks), "e": int(r.event_healed)} for r in ulc.itertuples()],
    "patients": [{"pid": r.patient_id, "A": int(r.treatment == "A"), "B": int(r.background_therapy_B),
                  "n_ulc": int((ulcers.patient_id == r.patient_id).sum()),
                  "n_vis": int(((visits.patient_id == r.patient_id) & (visits.assessed == 1)).sum()),
                  "last": int(r.last_assessed_week), "age": float(r.age_years),
                  "pain_change": None if pd.isna(pain[i]) else round(float(pain[i]), 1)}
                 for i, r in enumerate(patients.itertuples())],
    "visits": [{"pid": r.patient_id, "w": int(r.visit_week), "a": int(r.assessed),
                "du": None if pd.isna(r.active_total_du) else float(r.active_total_du)} for r in visits.itertuples()],
    "sizes": {"patients": len(patients), "ulcers": len(ulcers), "visits": len(visits)},
}
with open("web_app/src/data/real_data.json", "w") as f:
    json.dump(out, f)
print({k: len(v) if isinstance(v, list) else v for k, v in out.items()})
