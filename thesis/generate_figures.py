"""
Script to generate 5 publication-quality academic figures for the thesis manuscript.
All seasonal figures are drawn from the simulator output (simulation_data.json).
Figure 4 uses the 14 real calibration observations from the 2021 BINA lysimeter prototype.
"""

import json
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.dates as mdates
from datetime import datetime, timedelta

# Set academic publication style
plt.rcParams['font.family'] = 'DejaVu Serif'
plt.rcParams['font.size'] = 10
plt.rcParams['axes.labelsize'] = 11
plt.rcParams['axes.titlesize'] = 12
plt.rcParams['xtick.labelsize'] = 9
plt.rcParams['ytick.labelsize'] = 9
plt.rcParams['legend.fontsize'] = 9
plt.rcParams['figure.titlesize'] = 13
plt.rcParams['figure.dpi'] = 300

# Load simulator output exported by scripts/export_simulation_data.ts
with open('simulation_data.json') as f:
    data = json.load(f)

records = data['records']
awd_events = data['awdEvents']
metrics = data['metrics']

dat_list = [r['dat'] for r in records]
dates = [datetime.strptime(r['dateStr'], '%Y-%m-%d') for r in records]
rain_list = [r['rainfallMm'] for r in records]
standing_list = [r['standingWaterLevelCm'] for r in records]
perched_list = [r['perchedWaterLevelCm'] for r in records]
s1_list = [r['s1'] for r in records]
s2_list = [r['s2'] for r in records]
s3_list = [r['s3'] for r in records]
s4_list = [r['s4'] for r in records]

# Define calibrated IRRI/BRRI Safe AWD-15 growth stages
stages = [
    {'name': 'Establishment', 'start': 0, 'end': 14, 'color': '#e0f2fe', 'trigger': 0.0, 'target': 3.0},
    {'name': 'Active Tillering', 'start': 15, 'end': 65, 'color': '#f0fdf4', 'trigger': -15.0, 'target': 5.0},
    {'name': 'Panicle Init.', 'start': 66, 'end': 90, 'color': '#fef3c7', 'trigger': -10.0, 'target': 4.0},
    {'name': 'Flowering', 'start': 91, 'end': 105, 'color': '#fdf4ff', 'trigger': 2.0, 'target': 5.0},
    {'name': 'Grain Filling', 'start': 106, 'end': 140, 'color': '#fefce8', 'trigger': -15.0, 'target': 4.0},
    {'name': 'Ripening', 'start': 141, 'end': 157, 'color': '#f1f5f9', 'trigger': None, 'target': 0.0},
]

# -------------------------------------------------------------
# FIGURE 1: Simulated seasonal hydrological profile
# -------------------------------------------------------------
fig, (ax_rain, ax_water) = plt.subplots(
    2, 1, figsize=(11, 6.5), sharex=True, gridspec_kw={'height_ratios': [1, 2.5]}
)

# Top subplot: Precipitation
ax_rain.bar(dat_list, rain_list, color='#0284c7', width=0.8, label='Rainfall, ERA5 reanalysis (mm)')
ax_rain.set_ylabel('Precipitation\n(mm)', fontweight='bold')
ax_rain.set_ylim(0, max(rain_list) * 1.25)
ax_rain.grid(True, linestyle=':', alpha=0.5)
ax_rain.legend(loc='upper right', frameon=True, framealpha=0.9)

# Stage background shading on both axes
for st in stages:
    ax_rain.axvspan(st['start'], st['end'], color=st['color'], alpha=0.5, zorder=0)
    ax_water.axvspan(st['start'], st['end'], color=st['color'], alpha=0.5, zorder=0)
    mid_x = (st['start'] + st['end']) / 2
    ax_rain.text(mid_x, ax_rain.get_ylim()[1] * 0.82, st['name'], ha='center', va='center',
                 fontsize=8, fontweight='bold', color='#334155')

# Bottom subplot: Water Depth Dynamics
# Zero soil reference line
ax_water.axhline(0, color='#059669', linestyle='-', linewidth=1.5, label='Soil Surface (0.0 cm)')

# Safe AWD Trigger threshold step lines
trigger_x = []
trigger_y = []
for st in stages:
    if st['trigger'] is not None:
        ax_water.plot([st['start'], st['end']], [st['trigger'], st['trigger']], 
                      color='#dc2626', linestyle='--', linewidth=1.5, alpha=0.85)
ax_water.plot([], [], color='#dc2626', linestyle='--', linewidth=1.5, label='AWD Irrigation Trigger Threshold')

# Individual ultrasonic AWD tube traces
ax_water.plot(dat_list, s1_list, color='#38bdf8', linewidth=0.8, alpha=0.6, label='S1 (Northwest AWD Tube)')
ax_water.plot(dat_list, s2_list, color='#34d399', linewidth=0.8, alpha=0.6, label='S2 (Northeast AWD Tube)')
ax_water.plot(dat_list, s3_list, color='#fbbf24', linewidth=0.8, alpha=0.6, label='S3 (Southwest AWD Tube)')
ax_water.plot(dat_list, s4_list, color='#f43f5e', linewidth=0.8, alpha=0.6, label='S4 (Southeast AWD Tube)')

# Consolidated standing water level
ax_water.plot(dat_list, standing_list, color='#059669', linewidth=2.0, linestyle=':', 
              label='Consolidated Standing Water (≥0.0 cm)')

# Root-zone perched water table depth
ax_water.plot(dat_list, perched_list, color='#0f172a', linewidth=2.2, 
              label='Perched Water Table Depth (to -15 cm)')

# Mark Pumping Actuation Events
for ev in awd_events:
    ax_water.scatter(ev['dat'], ev['targetDepthCm'], color='#2563eb', marker='v', s=45, zorder=5)
ax_water.scatter([], [], color='#2563eb', marker='v', s=45, label='Automated Pump Refill Event')

ax_water.set_ylabel('Water Level Depth (cm)', fontweight='bold')
ax_water.set_xlabel('Days After Transplanting (DAT) — Boro Season 2024', fontweight='bold')
ax_water.set_ylim(-18, 8)
ax_water.set_xlim(0, 157)
ax_water.set_xticks(np.arange(0, 160, 20))
ax_water.grid(True, linestyle=':', alpha=0.6)

# Elegant legend
ax_water.legend(loc='lower left', ncol=3, frameon=True, framealpha=0.92, fontsize=8)

plt.tight_layout()
plt.savefig('fig1_seasonal_hydrology.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 1 generated successfully.")

# -------------------------------------------------------------
# FIGURE 2: Stage-Wise Water Delivery Comparison (AWD vs CF)
# -------------------------------------------------------------
fig, ax = plt.subplots(figsize=(9, 5))

stage_names = ['Establishment', 'Active Tillering', 'Panicle Init.', 'Flowering', 'Grain Filling', 'Ripening']
stage_days = [16, 51, 25, 14, 35, 17]

# Simulated conventional continuous flooding irrigation per stage (mm), same soil model
conv_events = data['convEvents']
conv_water = [round(sum(ev['waterAddedMm'] for ev in conv_events if st['start'] <= ev['dat'] <= st['end']) + (40.0 if st['start'] == 0 else 0.0), 1) for st in stages]

# Experimental AWD water delivered (Rainfall + AWD Irrigation) from field data
awd_irrigation = []
awd_rainfall = []
for st in stages:
    recs = [r for r in records if st['start'] <= r['dat'] <= st['end']]
    tot_rain = sum(r['rainfallMm'] for r in recs)
    tot_irrig = sum(ev['waterAddedMm'] for ev in awd_events if st['start'] <= ev['dat'] <= st['end']) + (40.0 if st['start'] == 0 else 0.0)
    awd_rainfall.append(round(tot_rain, 1))
    awd_irrigation.append(round(tot_irrig, 1))

x = np.arange(len(stage_names))
width = 0.36

rects1 = ax.bar(x - width/2, conv_water, width, label='Conventional continuous flooding (simulated)', 
                color='#cbd5e1', edgecolor='#64748b', linewidth=1)
rects2 = ax.bar(x + width/2, awd_irrigation, width, label='Automated AWD irrigation (simulated)', 
                color='#0284c7', edgecolor='#0369a1', linewidth=1)
rects3 = ax.bar(x + width/2, awd_rainfall, width, bottom=awd_irrigation, label='Rainfall (ERA5)', 
                color='#38bdf8', edgecolor='#0284c7', linewidth=1, hatch='//')

# Add water saving percentage labels
for i in range(len(stage_names)):
    tot_awd = awd_irrigation[i] + awd_rainfall[i]
    diff = conv_water[i] - awd_irrigation[i]
    pct = (diff / conv_water[i]) * 100 if conv_water[i] > 0 else 0
    if conv_water[i] > 0:
        ax.text(x[i] + width/2, tot_awd + 10, f'{-pct:+.0f}% irrig.', ha='center', va='bottom', 
                fontsize=8, fontweight='bold', color='#0f766e')

ax.set_ylabel('Water Delivered / Consumed (mm)', fontweight='bold')
ax.set_title('Stage-Wise Irrigation Water Delivery: Automated AWD vs. Conventional Flooding', 
             fontweight='bold', pad=12)
ax.set_xticks(x)
ax.set_xticklabels([f'{name}\n({days} days)' for name, days in zip(stage_names, stage_days)])
ax.set_ylim(0, max(max(conv_water), max(a + b for a, b in zip(awd_irrigation, awd_rainfall))) * 1.2)
ax.grid(True, axis='y', linestyle=':', alpha=0.6)
ax.legend(loc='upper right', frameon=True, framealpha=0.95)

plt.tight_layout()
plt.savefig('fig2_stage_water_balance.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 2 generated successfully.")

# -------------------------------------------------------------
# FIGURE 3: Irrigation Pumping Actuation Chronology & Flow Rates
# -------------------------------------------------------------
fig, (ax_vol, ax_dur) = plt.subplots(2, 1, figsize=(10, 6), sharex=True)

ev_dats = [e['dat'] for e in awd_events]
ev_vols = [e['volumeM3'] for e in awd_events]
ev_mins = [e['runtimeMinutes'] for e in awd_events]
ev_kwhs = [e['energyKwh'] for e in awd_events]
ev_depths = [e['waterAddedMm'] / 10 for e in awd_events]

# Volume Delivered Subplot
ax_vol.stem(ev_dats, ev_vols, linefmt='#2563eb', markerfmt='o', basefmt=' ')
ax_vol.set_ylabel('Volume Delivered\n($m^3$ / 500 $m^2$ plot)', fontweight='bold')
ax_vol.grid(True, linestyle=':', alpha=0.6)
ax_vol.set_ylim(0, 36)

for dat, vol, depth in zip(ev_dats, ev_vols, ev_depths):
    ax_vol.annotate(f'{vol:.1f}$m^3$\n(+{depth:.1f}cm)', xy=(dat, vol), xytext=(0, 6),
                    textcoords='offset points', ha='center', fontsize=7.5, fontweight='bold', color='#1e3a8a')

# Pump Runtime & Energy Subplot
bars = ax_dur.bar(ev_dats, ev_mins, width=2.5, color='#10b981', edgecolor='#047857', alpha=0.85, label='Runtime (min)')
ax_dur.axhline(60, color='#dc2626', linestyle='--', linewidth=1.2, label='Safety Watchdog Limit (60 min)')
ax_dur.set_ylabel('Pumping Duration\n(Minutes)', fontweight='bold')
ax_dur.set_xlabel('Days After Transplanting (DAT)', fontweight='bold')
ax_dur.set_xlim(0, 157)
ax_dur.set_xticks(np.arange(0, 160, 20))
ax_dur.set_ylim(0, 75)
ax_dur.grid(True, linestyle=':', alpha=0.6)
ax_dur.legend(loc='upper right', frameon=True, framealpha=0.9)

for dat, mins, kwh in zip(ev_dats, ev_mins, ev_kwhs):
    ax_dur.text(dat, mins + 1.5, f'{mins:.0f}m\n({kwh:.1f}kWh)', ha='center', va='bottom', fontsize=7, color='#065f46')

plt.suptitle(f'Simulated AWD pumping events (n = {len(awd_events)})', fontweight='bold', y=0.98)
plt.tight_layout()
plt.savefig('fig3_pumping_chronology.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 3 generated successfully.")

# -------------------------------------------------------------
# FIGURE 4: Sensor Metrological Accuracy & Field Residuals
# -------------------------------------------------------------
fig, (ax_reg, ax_hist) = plt.subplots(1, 2, figsize=(10, 4.5))

# 14 Field Validation Observations from BINA Lysimeter trials (Appendix 1)
obs_sensor = [4.00, 3.71, 3.84, 3.60, 3.76, 3.71, 3.64, 3.81, 3.79, 3.72, 3.47, 3.05, 3.24, 3.26]
obs_scale = [4.10, 3.60, 3.80, 3.40, 3.90, 3.90, 3.30, 3.80, 3.60, 3.60, 3.50, 2.90, 3.30, 3.30]

# Linear regression
poly = np.polyfit(obs_scale, obs_sensor, 1)
trend = np.poly1d(poly)
r_squared = np.corrcoef(obs_scale, obs_sensor)[0, 1]**2

x_fit = np.linspace(2.8, 4.2, 50)
ax_reg.scatter(obs_scale, obs_sensor, color='#0284c7', edgecolor='#0369a1', s=60, zorder=5, label='Calibration obs. (2021 prototype, n = 14)')
ax_reg.plot(x_fit, x_fit, color='#64748b', linestyle=':', label='1:1 Ground Truth Reference')
ax_reg.plot(x_fit, trend(x_fit), color='#dc2626', linestyle='-', linewidth=1.5, 
            label=f'Linear Fit: $y = {poly[0]:.3f}x + {poly[1]:.3f}$\n($R^2 = {r_squared:.3f}$, Mean Acc. = 96.5%)')

ax_reg.set_xlabel('Ground-Truth Manual Meter Scale (cm)', fontweight='bold')
ax_reg.set_ylabel('Ultrasonic Sensor Reading (cm)', fontweight='bold')
ax_reg.set_title('(a) Sensor Accuracy Calibration Curve', fontweight='bold')
ax_reg.set_xlim(2.7, 4.3)
ax_reg.set_ylim(2.7, 4.3)
ax_reg.grid(True, linestyle=':', alpha=0.6)
ax_reg.legend(loc='lower right', frameon=True, framealpha=0.92, fontsize=8)

# Residuals Error Distribution
errors = [s - m for s, m in zip(obs_sensor, obs_scale)]
ax_hist.hist(errors, bins=7, color='#10b981', edgecolor='#047857', alpha=0.75, rwidth=0.85)
ax_hist.axvline(0, color='#64748b', linestyle=':', linewidth=1.5)
ax_hist.axvline(np.mean(errors), color='#dc2626', linestyle='--', linewidth=1.5, 
                label=f'Mean Bias = {np.mean(errors):+.2f} cm\nStd. Dev (σ) = {np.std(errors):.2f} cm')

ax_hist.set_xlabel('Measurement Residual Error (cm)', fontweight='bold')
ax_hist.set_ylabel('Frequency (Count)', fontweight='bold')
ax_hist.set_title('(b) Error Distribution Residuals', fontweight='bold')
ax_hist.grid(True, linestyle=':', alpha=0.6)
ax_hist.legend(loc='upper right', frameon=True, framealpha=0.92, fontsize=8)

plt.tight_layout()
plt.savefig('fig4_sensor_calibration.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 4 generated successfully.")

# -------------------------------------------------------------
# FIGURE 5: Quadrant Micro-Topography & Spatial Heterogeneity
# -------------------------------------------------------------
fig, ax = plt.subplots(figsize=(9, 4.8))

# Select a 25-day drydown cycle during Active Tillering (DAT 35 to 60)
dat_slice = range(35, 61)
slice_recs = [r for r in records if r['dat'] in dat_slice]

t_dats = [r['dat'] for r in slice_recs]
t_s1 = [r['s1'] for r in slice_recs]
t_s2 = [r['s2'] for r in slice_recs]
t_s3 = [r['s3'] for r in slice_recs]
t_s4 = [r['s4'] for r in slice_recs]
t_cons = [r['standingWaterLevelCm'] for r in slice_recs]

ax.plot(t_dats, t_s1, color='#38bdf8', linewidth=1.6, marker='o', markersize=3.5, label='S1 (Inlet / NW Quadrant: +0.55 cm Bed Relief)')
ax.plot(t_dats, t_s2, color='#34d399', linewidth=1.6, marker='s', markersize=3.5, label='S2 (NE Quadrant: +0.10 cm Bed Relief)')
ax.plot(t_dats, t_s3, color='#fbbf24', linewidth=1.6, marker='^', markersize=4.0, label='S3 (Natural Depression / SW: -0.60 cm Relief)')
ax.plot(t_dats, t_s4, color='#f43f5e', linewidth=1.6, marker='d', markersize=3.5, label='S4 (Bund Perimeter / SE: -0.15 cm Relief)')
ax.plot(t_dats, t_cons, color='#0f172a', linewidth=2.4, linestyle='--', label='Consolidated Quorum Median Depth')

ax.axhline(0, color='#059669', linestyle='-', linewidth=1.2, alpha=0.8, label='Soil Surface (Puddle Depletion)')
ax.set_ylabel('Standing Water Depth (cm)', fontweight='bold')
ax.set_xlabel('Days After Transplanting (DAT) — Active Tillering AWD Window', fontweight='bold')
ax.set_title('Simulated water level across the four quadrant tubes (modelled micro-relief)', fontweight='bold')
ax.set_xlim(35, 60)
ax.grid(True, linestyle=':', alpha=0.6)
ax.legend(loc='upper right', frameon=True, framealpha=0.92, fontsize=8.5)

plt.tight_layout()
plt.savefig('fig5_quadrant_heterogeneity.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 5 generated successfully.")

# -------------------------------------------------------------
# FIGURE 6: Sensitivity of water saving to planting date, trigger rule and percolation
# -------------------------------------------------------------
sens = data['sensitivity']
fig, ax = plt.subplots(figsize=(9, 4.5))
groups = []
for dad in (True, False):
    for perc in sorted({r['percolationMmDay'] for r in sens}):
        vals = [r['waterSavedPct'] for r in sens if r['dadTriggerEnabled'] == dad and r['percolationMmDay'] == perc]
        groups.append((f"{'DAD on' if dad else 'DAD off'}\n{perc:.1f} mm/d", vals, dad))
for i, (label, vals, dad) in enumerate(groups):
    color = '#0284c7' if dad else '#f59e0b'
    ax.scatter([i] * len(vals), vals, color=color, s=36, zorder=3, alpha=0.85)
    ax.plot([i - 0.25, i + 0.25], [np.median(vals)] * 2, color='#0f172a', linewidth=2, zorder=4)
ax.axhline(0, color='#64748b', linewidth=1, linestyle=':')
ax.set_xticks(range(len(groups)))
ax.set_xticklabels([g[0] for g in groups], fontsize=9)
ax.set_ylabel('Irrigation water saved vs. conventional (%)', fontweight='bold')
ax.set_title('Simulated water saving across six planting dates (dots) with median (bar)', fontweight='bold')
ax.grid(True, axis='y', linestyle=':', alpha=0.6)
plt.tight_layout()
plt.savefig('fig6_sensitivity.png', dpi=300, bbox_inches='tight')
plt.close()
print("Figure 6 generated successfully.")
