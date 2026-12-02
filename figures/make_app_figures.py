# Make the Python figures shown in the app's "Read in detail" panel.
# Inputs : the 3 CSV files + web_app/src/data/sim_results.json (the numbers of the submitted notebook,
#          checked by web_app/check_app_numbers.py), so a figure always shows the same numbers as the app.
# Output : web_app/src/assets/explain/*.png
#   run from the project folder:  python web_app/figures/make_app_figures.py
import json, os, shutil
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "web_app", "src", "assets", "explain")
os.makedirs(OUT, exist_ok=True)
sim = json.load(open(os.path.join(ROOT, "web_app", "src", "data", "sim_results.json"), encoding="utf-8"))

# the app's colours: sildenafil teal, placebo grey, bosentan violet, healed green, censored orange
A, P, B, HEAL, CENS, RED, BLUE, GOLD, INK, MUTED, RULE = (
    "#0c8599", "#868e96", "#7048e8", "#2f9e44", "#e8590c", "#e03131", "#1c7ed6", "#f59f00", "#172033", "#5b6478", "#dde3ec")
plt.rcParams.update({
    "font.size": 10.5, "axes.edgecolor": RULE, "axes.labelcolor": INK, "xtick.color": MUTED, "ytick.color": MUTED,
    "axes.spines.top": False, "axes.spines.right": False, "axes.titleweight": "bold", "axes.titlesize": 12,
    "axes.titlelocation": "left", "figure.facecolor": "white", "axes.facecolor": "white", "axes.grid": True,
    "grid.color": "#eef2f7", "grid.linewidth": 1, "axes.axisbelow": True,
})


def load(name):
    df = pd.read_csv(os.path.join(ROOT, name), skipinitialspace=True)
    df.columns = df.columns.str.strip()
    for c in df.select_dtypes("object"):
        df[c] = df[c].str.strip()
    return df


def save(fig, name):
    fig.savefig(os.path.join(OUT, name), dpi=110, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print(f"  {name:28s} {os.path.getsize(os.path.join(OUT, name)) // 1024:4d} KB")


patients, ulcers = load("patients.csv"), load("ulcers.csv")
ulc = ulcers.merge(patients[["patient_id", "treatment", "background_therapy_B"]], on="patient_id")
ulc["A"] = (ulc.treatment == "A").astype(int)
ulc["B"] = ulc.background_therapy_B

# 1. dummy table: 2 small files joined into 1 row per ulcer --------------------------------------------
fig, axs = plt.subplots(1, 3, figsize=(11.5, 2.7), gridspec_kw={"width_ratios": [1.1, 1.3, 2.1]})
pt = [["P001", "A", "0"], ["P002", "A", "1"], ["P003", "Placebo", "0"]]
ut = [["D001", "P001", "8", "1"], ["D002", "P001", "8", "1"], ["D003", "P001", "12", "0"], ["D004", "P002", "8", "1"], ["D007", "P003", "12", "0"], ["D008", "P003", "4", "1"]]
jt = [["D001", "P001", "1", "0", "8", "1"], ["D002", "P001", "1", "0", "8", "1"], ["D003", "P001", "1", "0", "12", "0"],
      ["D004", "P002", "1", "1", "8", "1"], ["D007", "P003", "0", "0", "12", "0"], ["D008", "P003", "0", "0", "4", "1"]]
for ax, rows, cols, title, colw in [
    (axs[0], pt, ["patient_id", "treatment", "B"], "patients.csv", None),
    (axs[1], ut, ["du_id", "patient_id", "time", "healed"], "ulcers.csv", None),
    (axs[2], jt, ["du_id", "patient_id", "A", "B", "time_weeks", "event_healed"], "joined on patient_id: 1 row = 1 ulcer", None)]:
    ax.axis("off")
    t = ax.table(cellText=rows, colLabels=cols, loc="upper center", cellLoc="center")
    t.auto_set_font_size(False); t.set_fontsize(8.6); t.scale(1, 1.25); t.auto_set_column_width(list(range(len(cols))))
    for (r, c), cell in t.get_celld().items():
        cell.set_edgecolor(RULE)
        if r == 0:
            cell.set_facecolor("#eef2f7"); cell.set_text_props(weight="bold", color=INK)
        elif ax is axs[2] and cols[c] == "event_healed" and rows[r - 1][c] == "0":
            cell.set_facecolor("#fff4e6")
    ax.set_title(title, fontsize=10, loc="left", color=INK)
fig.text(0.29, 0.45, "+", fontsize=22, color=MUTED, ha="center")
fig.text(0.545, 0.45, "→", fontsize=22, color=MUTED, ha="center")
fig.text(0.62, 0.02, "orange = censored (still open at the last visit)", fontsize=8.5, color=CENS)
save(fig, "f01_join_table.png")

# 2. censoring: one line per ulcer (the first 24 ulcers of the file) ---------------------------------
sub = ulc.head(24).iloc[::-1]
fig, ax = plt.subplots(figsize=(7.2, 4.2))
for k, r in enumerate(sub.itertuples()):
    col = A if r.A else P
    ax.plot([0, r.time_weeks], [k, k], color=col, lw=2.2, alpha=0.8)
    if r.event_healed:
        ax.scatter(r.time_weeks, k, s=46, color=HEAL, zorder=3)
    else:
        ax.scatter(r.time_weeks, k, s=60, marker="x", color=CENS, zorder=3, linewidths=2.2)
ax.set_yticks(range(len(sub)), [f"{d} ({p})" for d, p in zip(sub.du_id, sub.patient_id)], fontsize=7.5)
ax.set_xticks([0, 4, 8, 12], ["week 0", "week 4", "week 8", "week 12"])
ax.grid(axis="y", visible=False)
n_c = int((ulcers.event_healed == 0).sum())
ax.set_title(f"Censored ulcers: we stop watching them while still open ({n_c} of {len(ulcers)})")
ax.scatter([], [], color=HEAL, label="healed at this visit")
ax.scatter([], [], marker="x", color=CENS, label="censored: still open at the last visit")
ax.plot([], [], color=A, label="sildenafil"); ax.plot([], [], color=P, label="placebo")
ax.legend(loc="lower right", fontsize=8, frameon=False)
save(fig, "f02_censoring.png")

# 3-5. reuse the checked figures of explanations/hypothesis_testing (KM 4 groups, b1 b2 b3 grid, b3 -> p, forest)
for src, dst in [("fig13_km_four_groups.png", "f03_km_four_groups.png"), ("fig14_b1_b2_b3_grid.png", "f04_b_grid.png"),
                 ("fig16_b3_to_p.png", "f05_b3_to_p.png"), ("fig15_forest_hr.png", "f05b_forest_hr.png"), ("fig8_all_tests_pvalues.png", "f05c_all_tests.png")]:
    shutil.copy(os.path.join(ROOT, "explanations", "hypothesis_testing", src), os.path.join(OUT, dst))
    print(f"  {dst:28s} (copied from explanations/hypothesis_testing/{src})")

# 6. the generator copies the real trial (check S1: % healed per group) --------------------------------
S1 = sim["checks"]["S1"]
fig, ax = plt.subplots(figsize=(7.2, 3.4))
x = np.arange(len(S1))
ax.bar(x - 0.19, [r["real"] for r in S1], 0.38, color=INK, label="real 83 patients")
ax.bar(x + 0.19, [r["virtual"] for r in S1], 0.38, color=GOLD, label="virtual patients (generator)")
for i, r in enumerate(S1):
    ax.text(i - 0.19, r["real"] + 1.5, f"{r['real']:.0f}", ha="center", fontsize=9)
    ax.text(i + 0.19, r["virtual"] + 1.5, f"{r['virtual']:.0f}", ha="center", fontsize=9)
ax.set_xticks(x, [r["group"].replace(" / ", "\n") for r in S1], fontsize=9)
ax.set_ylim(0, 105); ax.set_ylabel("% of ulcers healed by week 12")
ax.set_title("Check S1: the generator heals ulcers like the real trial")
ax.legend(frameon=False, fontsize=9, loc="upper left")
save(fig, "f06_generator_s1.png")

# 7. B4: p-values of 2,000 trials with NO interaction --------------------------------------------------
pv = np.array(sim["trials"]["H false | 83"]["p"])
S3 = sim["checks"]["S3"]
fig, ax = plt.subplots(figsize=(7.2, 3.6))
bins = np.arange(0, 1.0001, 0.05)
cnt, _ = np.histogram(pv, bins)
ax.bar(bins[:-1], cnt, width=0.05, align="edge", color=[RED] + [BLUE] * 19, edgecolor="white")
ax.axhline(len(pv) * 0.05, color=INK, ls="--", lw=1.2)
ax.text(0.98, len(pv) * 0.05 + 4, "a fair test: 5% of trials in every bar", ha="right", fontsize=9, color=INK)
ax.annotate(f"p < 0.05: {S3['rate %']:.2f}% of trials\n(95% CI {S3['CI low %']:.1f} to {S3['CI high %']:.1f}%)",
            xy=(0.025, cnt[0]), xytext=(0.18, cnt[0] + 25), color=RED, fontsize=10, fontweight="bold",
            arrowprops=dict(arrowstyle="->", color=RED))
ax.set_xlabel("p-value of the interaction test"); ax.set_ylabel("number of virtual trials")
ax.set_ylim(0, cnt[0] + 70)
ax.set_title(f"{len(pv):,} virtual trials where H is FALSE (83 patients)")
save(fig, "f07_null_pvalues.png")

# 8. B5: power vs number of patients --------------------------------------------------------------------
G = sim["power_grid"]
fig, ax = plt.subplots(figsize=(7.2, 3.8))
cols = {1.0: P, 1.5: B, 2.0: BLUE, 2.45: GOLD, 3.0: HEAL}
for j, hr in enumerate(G["hr"]):
    ys = [row[j] for row in G["table"]]
    ax.plot(G["patients"], ys, "-o", color=cols[hr], lw=2.4 if hr == 2.45 else 1.8, ms=5, label=f"true interaction {hr}")
ax.axhline(80, color=INK, ls="--", lw=1.1); ax.text(605, 81.5, "80% goal", ha="right", fontsize=9)
ax.axvline(83, color=RED, ls=":", lw=1.4); ax.text(88, 3, "SEDUCE: 83 patients", color=RED, fontsize=9)
ax.set_xlabel("patients in the trial"); ax.set_ylabel("power (% of trials with p < 0.05)")
ax.set_ylim(0, 103); ax.legend(frameon=False, fontsize=8.5, loc="lower right")
ax.set_title("Power of the interaction test (each point = 500 to 2,000 virtual trials)")
save(fig, "f08_power_curve.png")

# 9. C7: four-cell scenarios, power at 83 / 200 / 400 patients --------------------------------------
c7 = sim["c7"]
fig, ax = plt.subplots(figsize=(7.2, 3.6))
x = np.arange(len(c7))
for k, (n, col) in enumerate(zip([83, 200, 400], ["#a5d8ff", BLUE, INK])):
    ax.bar(x + (k - 1) * 0.26, [s["power"][k] for s in c7], 0.26, color=col, label=f"{n} patients")
ax.axhline(80, color=INK, ls="--", lw=1)
ax.set_xticks(x, [s["name"].replace(" (", "\n(") for s in c7], fontsize=8.5)
ax.set_ylabel("power %"); ax.set_ylim(0, 105); ax.legend(frameon=False, fontsize=8.5, loc="upper left")
ax.set_title("H written as % healed at week 12: power of each scenario")
save(fig, "f09_four_cells.png")

# 10. C8: confounding by severity --------------------------------------------------------------------
c8 = sim["c8"]
fig, ax = plt.subplots(figsize=(7.2, 3.6))
y = np.arange(len(c8))[::-1]
colr = [P, P, RED, HEAL, RED, HEAL]
ax.barh(y, [r["rate"] for r in c8], color=colr, height=0.6)
ax.errorbar([r["rate"] for r in c8], y, xerr=[[r["rate"] - r["lo"] for r in c8], [r["hi"] - r["rate"] for r in c8]], fmt="none", ecolor=INK, capsize=3)
for yy, r in zip(y, c8):
    ax.text(r["hi"] + 0.6, yy, f"{r['rate']:.1f}%", va="center", fontsize=9)
ax.axvline(5, color=INK, ls="--", lw=1); ax.text(5.2, y[0] + 0.45, "5% = fair", fontsize=8.5)
ax.set_yticks(y, [f"{r['key']}: {r['name']}" if r["n"] == 83 else f"{r['key']} again, with 300 patients" for r in c8], fontsize=8.3)
ax.set_xlabel("% of trials that find a FAKE interaction (true interaction = 1)")
ax.set_xlim(0, 33); ax.grid(axis="y", visible=False)
ax.set_title("Can severity fake H? (red = fake signal, green = adjusted)")
save(fig, "f10_confounding.png")

# 11. C9: winner's curse (true interaction 1.5, 83 patients) -------------------------------------------
cl = sim["c9"]["cloud"]
hr, p = np.array(cl["hr"]), np.array(cl["p"])
row = next(r for r in sim["c9"]["table"] if r["true"] == 1.5)
fig, ax = plt.subplots(figsize=(7.2, 3.6))
bins = np.exp(np.linspace(np.log(0.3), np.log(8), 45))
ax.hist(hr, bins, color="#d0d7e2", label=f"all {len(hr):,} trials (median {row['all']:.2f})")
ax.hist(hr[(p >= 0.05) & (p < 0.10)], bins, color=GOLD, label=f"0.05 ≤ p < 0.10, like ours (median {row['near']:.2f})")
ax.hist(hr[p < 0.05], bins, color=RED, alpha=0.85, label=f"p < 0.05 (median {row['sig']:.2f})")
top = ax.get_ylim()[1] * 1.45
ax.set_ylim(0, top)
ax.axvline(1.5, color=INK, lw=1.6); ax.text(1.47, top * 0.62, "truth 1.5", fontsize=9, ha="right")
ax.axvline(2.45, color=A, lw=1.6, ls="--"); ax.text(2.52, top * 0.62, "our 2.45", fontsize=9, color=A)
ax.set_xscale("log"); ax.set_xticks([0.5, 1, 1.5, 2, 3, 5], ["0.5", "1", "1.5", "2", "3", "5"])
ax.set_xlabel("interaction HR reported by an 83-patient trial"); ax.set_ylabel("trials")
ax.legend(frameon=False, fontsize=8.3, loc="upper left")
ax.set_title("Winner's curse: the trials that look 'nearly significant' overestimate")
save(fig, "f11_winners_curse.png")

# 12. C10: designs, patients needed for 80% power -----------------------------------------------------
d = sim["c10"]["designs"]
fig, ax = plt.subplots(figsize=(7.2, 3.2))
y = np.arange(len(d))[::-1]
best = min(x["n80"] for x in d)
ax.barh(y, [x["n80"] for x in d], color=[HEAL if x["n80"] == best else (P if "count" in x["name"] else BLUE) for x in d], height=0.6)
for yy, x in zip(y, d):
    ax.text(x["n80"] + 6, yy, f"~{x['n80']}", va="center", fontsize=9.5, fontweight="bold")
ax.set_yticks(y, [x["name"] for x in d]); ax.set_xlim(0, 540); ax.grid(axis="y", visible=False)
ax.set_xlabel("patients needed for 80% power (true interaction 2.0 as Cox sees it)")
ax.set_title("Which new trial needs the fewest patients?")
save(fig, "f12_designs.png")

# 13. C11: robustness, power at 83 and 300 patients per simulator variant ------------------------------
v = sim["c11"]
fig, ax = plt.subplots(figsize=(7.2, 3.6))
y = np.arange(len(v))[::-1]
ax.barh(y + 0.19, [r["p300"] for r in v], 0.38, color=INK, label="300 patients")
ax.barh(y - 0.19, [r["p83"] for r in v], 0.38, color="#a5d8ff", label="83 patients")
ax.axvline(80, color=INK, ls="--", lw=1)
ax.set_yticks(y, [r["name"] for r in v], fontsize=9); ax.set_xlim(0, 100); ax.grid(axis="y", visible=False)
ax.set_xlabel("power %"); ax.legend(frameon=False, fontsize=8.5, loc="lower right")
ax.set_title("Same question, 7 different simulators: the direction holds")
save(fig, "f13_robustness.png")

# 14. the whole pipeline as one picture ----------------------------------------------------------------
stages = [("1 Data", "83 patients\n192 ulcers\n55 censored"), ("2 Question", "A = sildenafil\nB = bosentan\nH: is A better\nwith B?"),
          ("3 Real test", "Cox\ninteraction\nHR 2.45\np = 0.08"), ("4 Paper", "same counts\nunderpowered"),
          ("5 Trust", f"false alarms\n{S3['rate %']:.2f}%"), ("6 Power", f"83 patients:\n{G['table'][0][G['hr'].index(2.45)]:.0f}% power"),
          ("7 Explore H", "2.45 likely\ntoo high;\nenrich to\n50% on B"), ("8 Decision", "not enough\nevidence;\nnew trial\n~250-300")]
fig, ax = plt.subplots(figsize=(11, 2.7)); ax.axis("off"); ax.set_xlim(0, 8); ax.set_ylim(0, 1)
cmap = [INK, B, A, P, GOLD, BLUE, RED, HEAL]
for k, ((t, s), col) in enumerate(zip(stages, cmap)):
    ax.add_patch(FancyBboxPatch((k + 0.06, 0.08), 0.84, 0.84, boxstyle="round,pad=0.0,rounding_size=0.08", fc="white", ec=col, lw=2.2))
    ax.add_patch(FancyBboxPatch((k + 0.06, 0.70), 0.84, 0.22, boxstyle="round,pad=0.0,rounding_size=0.08", fc=col, ec=col))
    ax.text(k + 0.48, 0.81, t, ha="center", va="center", color="white", fontsize=9, fontweight="bold")
    ax.text(k + 0.48, 0.38, s, ha="center", va="center", color=INK, fontsize=8, linespacing=1.3)
    if k < 7:
        ax.annotate("", xy=(k + 1.06, 0.5), xytext=(k + 0.90, 0.5), arrowprops=dict(arrowstyle="->", color=MUTED, lw=1.5))
save(fig, "f14_pipeline.png")
print("done ->", OUT)

# 15. paper crops used in the detail panel (cut by prepare_notebook/make_paper_crops_followup.py, same as the notebook)
CROPS = ["paper_t1_abstract_drug", "paper_t1_bosentan_rule", "paper_t2_withdrawals", "paper_t3_inaccurate_time", "paper_t2_primary_hr",
         "paper_t2_bosentan_subgroup", "paper_t2_per_protocol", "paper_t3_dose_recruitment", "paper_t3_sample_size_plan",
         "paper_t3_high_placebo", "paper_t3_conclusion"]
os.makedirs(os.path.join(OUT, "paper"), exist_ok=True)
for c in CROPS:
    shutil.copy(os.path.join(ROOT, "followup_figures", c + ".png"), os.path.join(OUT, "paper", c + ".png"))
info = json.load(open(os.path.join(ROOT, "followup_figures", "crops.json"), encoding="utf-8"))
json.dump({c: info[c] for c in CROPS}, open(os.path.join(OUT, "paper", "crops.json"), "w", encoding="utf-8"), indent=1)
print(f"  {len(CROPS)} paper crops copied to {os.path.join(OUT, 'paper')}")
