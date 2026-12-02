# Check that the numbers the app shows are the numbers of the SUBMITTED notebook.
# It reads the printed outputs of the executed Ubaid_DU_followup_answers.ipynb (nothing is re-run)
# and looks for every number of src/data/sim_results.json that the app writes on screen.
#   run from the project folder:  python web_app/check_app_numbers.py
import json, os, sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
nb = json.load(open(os.path.join(ROOT, "Ubaid_DU_followup_answers.ipynb"), encoding="utf-8"))
sim = json.load(open(os.path.join(ROOT, "web_app", "src", "data", "sim_results.json"), encoding="utf-8"))


def out_text(c):
    t = []
    for o in c.get("outputs", []):
        if "text" in o:
            t.append("".join(o["text"]))
        elif "data" in o and "text/plain" in o["data"]:
            t.append("".join(o["data"]["text/plain"]))
        if "data" in o and "text/html" in o["data"]:
            t.append("".join(o["data"]["text/html"]))
    return "\n".join(t)


OUT = "\n".join(out_text(c) for c in nb["cells"] if c["cell_type"] == "code")
f1 = lambda v: f"{v:.1f}"

# (where in the app, the number as the notebook prints it)
want = [("real: sildenafil HR", "1.42"), ("real: p", "0.18"), ("real: interaction HR", "2.45"),
        ("real: interaction CI", "0.897"), ("real: interaction CI", "6.719")]
S3 = sim["checks"]["S3"]
want += [("B4 false alarms", f"{S3['rate %']:.2f}"), ("B4 CI low", f"{S3['CI low %']:.2f}"), ("B4 CI high", f"{S3['CI high %']:.2f}")]
want += [(f"B4 false alarms, {r['patients']} patients", f1(r["rate"])) for r in sim["checks"]["S3_by_n"][1:]]
want += [("B6 healed after last visit (broken generator)", "213")]
G = sim["power_grid"]
for i, n in enumerate(G["patients"]):
    for j, hr in enumerate(G["hr"]):
        want.append((f"B5 power, {n} patients, HR {hr}", f1(G["table"][i][j])))
want += [(f"B5 patients for 80%, HR {k}", str(v)) for k, v in G["n80"].items() if v]
for s in sim["c7"]:
    want += [(f"C7 {s['name']}, power", f1(p)) for p in s["power"]]
for r in sim["c8"]:
    want.append((f"C8 {r['name']} ({r['n']} patients)", f1(r["rate"])))
for r in sim["c9"]["table"]:
    want += [(f"C9 true {r['true']}: median of nearly significant trials", f"{r['near']:.2f}"),
             (f"C9 true {r['true']}: median of significant trials", f"{r['sig']:.2f}")]
for d in sim["c10"]["designs"]:
    want.append((f"C10 {d['name']}: patients for 80%", str(d["n80"])))
for v in sim["c11"]:
    want += [(f"C11 {v['name']}: power 83", f1(v["p83"])), (f"C11 {v['name']}: power 300", f1(v["p300"]))]

miss = [(w, n) for w, n in want if n not in OUT]
print(f"{len(want)} numbers shown by the app, {len(want) - len(miss)} found in the notebook outputs")
for w, n in miss:
    print(f"  NOT FOUND  {n:>8s}   {w}")
print("\nAPP = NOTEBOOK" if not miss else "\nSOME NUMBERS DIFFER")
sys.exit(1 if miss else 0)
