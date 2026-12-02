import type { SimulationSummaryMetrics, SimulatorConfig } from '../../types';
import sensitivity from '../../data/sensitivitySummary.json';

export const BIBTEX_CONTENT = `@book{allen1998fao,
  title={Crop Evapotranspiration: Guidelines for Computing Crop Water Requirements},
  author={Allen, R. G. and Pereira, L. S. and Raes, D. and Smith, M.},
  series={FAO Irrigation and Drainage Paper},
  number={56},
  publisher={Food and Agriculture Organization of the United Nations},
  address={Rome},
  year={1998}
}

@article{bouman2001field,
  title={Field water management to save water and increase its productivity in irrigated lowland rice},
  author={Bouman, B. A. M. and Tuong, T. P.},
  journal={Agricultural Water Management},
  volume={49},
  number={1},
  pages={11--30},
  year={2001}
}

@article{lampayan2015adoption,
  title={Adoption and economics of alternate wetting and drying water management for irrigated lowland rice},
  author={Lampayan, R. M. and Rejesus, R. M. and Singleton, G. R. and Bouman, B. A. M.},
  journal={Field Crops Research},
  volume={170},
  pages={95--108},
  year={2015}
}

@article{carrijo2017rice,
  title={Rice yields and water use under alternate wetting and drying irrigation: A meta-analysis},
  author={Carrijo, D. R. and Lundy, M. E. and Linquist, B. A.},
  journal={Field Crops Research},
  volume={203},
  pages={173--180},
  year={2017}
}

@article{tuong2005more,
  title={More rice, less water: Integrated approaches for increasing water productivity in irrigated rice-based systems in {Asia}},
  author={Tuong, T. P. and Bouman, B. A. M. and Mortimer, M.},
  journal={Plant Production Science},
  volume={8},
  number={3},
  pages={231--241},
  year={2005}
}

@article{linquist2015reducing,
  title={Reducing greenhouse gas emissions, water use, and grain arsenic levels in rice systems},
  author={Linquist, B. A. and Anders, M. M. and Adviento-Borbe, M. A. A. and Chaney, R. L. and Nalley, L. L. and da Rosa, E. F. F. and van Kessel, C.},
  journal={Global Change Biology},
  volume={21},
  number={1},
  pages={407--417},
  year={2015}
}

@article{hersbach2020era5,
  title={The {ERA5} global reanalysis},
  author={Hersbach, H. and Bell, B. and Berrisford, P. and others},
  journal={Quarterly Journal of the Royal Meteorological Society},
  volume={146},
  number={730},
  pages={1999--2049},
  year={2020}
}

@book{iglewicz1993outliers,
  title={How to Detect and Handle Outliers},
  author={Iglewicz, B. and Hoaglin, D. C.},
  publisher={ASQC Quality Press},
  address={Milwaukee, WI},
  year={1993}
}

@article{masseroni2018automatic,
  title={Evaluating performances of the first automatic system for paddy irrigation in {Europe}},
  author={Masseroni, D. and Moller, P. and Tyrell, R. and Romani, M. and Lasagna, A. and Sali, G. and Facchi, A. and Gandolfi, C.},
  journal={Agricultural Water Management},
  volume={201},
  pages={58--69},
  year={2018}
}

@techreport{khan2021prototype,
  title={Design and development of an automated irrigation system for rice field},
  author={Khan, M. T. H.},
  type={B.Sc. project report},
  institution={Department of Farm Power and Machinery, Bangladesh Agricultural University},
  address={Mymensingh},
  year={2021}
}
`;

/** Escapes characters that LaTeX treats specially in free text. */
const tex = (s: string) => s.replace(/([%&#_$])/g, '\\$1');

export function generateMainTex(metrics: SimulationSummaryMetrics, config: SimulatorConfig): string {
  const m = metrics;
  const f1 = (n: number) => n.toFixed(1);
  const perc = config.field.percolationMmDay ?? 1.6;
  const dadOn = config.safety.dadTriggerEnabled ?? true;
  const pumpKw = (config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100);
  const r2 = Number.isFinite(m.sensorAgreementR2) ? m.sensorAgreementR2.toFixed(2) : 'n/a';
  const sOn = `${f1(sensitivity.dadOn.minPct)}\\% to ${f1(sensitivity.dadOn.maxPct)}\\%`;
  const sOff = `${f1(sensitivity.dadOff.minPct)}\\% to ${f1(sensitivity.dadOff.maxPct)}\\%`;

  const stageRows = m.stageWaterFulfillments
    .map(
      (s) =>
        `${tex(s.stageName)} & ${s.datStart}--${s.datEnd} & ${s.requiredWaterMm.toFixed(0)} & ${f1(s.rainfallMm)} & ${f1(s.irrigationAwdMm)} & ${s.fulfillmentPct.toFixed(0)}\\% \\\\`
    )
    .join('\n');

  const figure = (file: string, label: string, caption: string, wide = false) => `\\begin{figure${wide ? '*' : ''}}[t]
\\centering
\\includegraphics[width=${wide ? '0.95' : '0.48'}\\textwidth]{${file}}
\\caption{${caption}}
\\label{fig:${label}}
\\end{figure${wide ? '*' : ''}}`;

  return `\\documentclass[journal,10pt,twocolumn]{IEEEtran}

\\usepackage[utf8]{inputenc}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{cite}
\\usepackage{microtype}
\\usepackage{url}
\\usepackage[colorlinks=true,linkcolor=blue,citecolor=blue,urlcolor=blue]{hyperref}

\\graphicspath{{figures/}}

\\begin{document}

\\title{Design, Prototype Calibration and Simulation-Based Evaluation of a Multi-Sensor Controller for Safe Alternate Wetting and Drying in Boro Rice}

\\author{Md.~Tahmid~Hassan~Khan%
\\thanks{The author is with the Department of Farm Power and Machinery, Bangladesh Agricultural University, Mymensingh-2202, Bangladesh.}%
\\thanks{Working draft. Seasonal results are simulation outputs (transplanting ${config.field.transplantingDate}, percolation ${perc}~mm/day, DAD backup trigger ${dadOn ? 'on' : 'off'}).}}

\\maketitle

\\begin{abstract}
Alternate wetting and drying (AWD) can reduce irrigation water in Boro rice, but adoption is limited by the need to inspect field-water tubes by hand. This paper describes a controller that reads four ultrasonic sensors mounted over perforated field-water tubes, rejects faulty readings with a median-based consensus filter, and switches the pump through a stage-aware finite-state machine. A 2021 laboratory prototype established the sensing approach in a lysimeter~\\cite{khan2021prototype}. The seasonal behaviour of the proposed field-scale controller was then evaluated in simulation, driving a daily water-balance model with ERA5 reanalysis weather for Mymensingh~\\cite{hersbach2020era5}. For the reported configuration, the simulated AWD controller applied ${f1(m.totalAwdWaterMm)}~mm against ${f1(m.totalConvWaterMm)}~mm for simulated continuous flooding, a saving of ${f1(m.waterSavedPct)}\\% (${f1(m.waterSavedMm)}~mm), with ${m.totalAwdEvents} pump events and ${f1(m.energySavedPct)}\\% less pumping energy. Across ${sensitivity.dadOn.runs} runs varying planting date and percolation rate, savings ranged from ${sOn} with the days-after-drying backup trigger enabled, and from ${sOff} without it. Grain yield was not measured or simulated. A field season with the four-tube system is required to confirm these results.
\\end{abstract}

\\begin{IEEEkeywords}
Alternate wetting and drying, Boro rice, ultrasonic level sensing, outlier rejection, irrigation automation, simulation.
\\end{IEEEkeywords}

\\section{Introduction}
Boro rice in Bangladesh is grown in the dry season and depends on groundwater pumped from tubewells. Continuous ponding loses water to seepage and percolation~\\cite{bouman2001field,tuong2005more}. Safe AWD lets the perched water table fall to 15~cm below the soil surface before re-flooding, and field studies report water savings of roughly 15--30\\% with little or no yield loss when the threshold is respected~\\cite{lampayan2015adoption,carrijo2017rice}. AWD can also reduce methane emissions~\\cite{linquist2015reducing}. In practice the farmer must check a field-water tube every day, which is the main barrier to adoption~\\cite{lampayan2015adoption}.

Automatic paddy irrigation has been demonstrated elsewhere~\\cite{masseroni2018automatic}, but low-cost systems for smallholder Boro fields remain rare. This work contributes (1) a controller design with four tube-mounted ultrasonic sensors and a consensus filter that tolerates one faulty sensor; (2) a calibration of the sensing approach from the 2021 prototype~\\cite{khan2021prototype}; and (3) an open, reproducible simulator that estimates seasonal water, energy and pumping behaviour and compares it with continuous flooding under the same weather and soil assumptions.

\\section{System Design}
\\subsection{Prototype and Proposed Field System}
The 2021 prototype used an ESP32 microcontroller, downward-facing ultrasonic sensors, a relay and a small pump, and was tested in a lysimeter at BINA, Mymensingh~\\cite{khan2021prototype}. The proposed field system extends this to four sub-stations, one per field quadrant. Each holds an ultrasonic sensor in the cap of a perforated PVC field-water tube, which shields the measurement from canopy echoes and surface ripples, and sends readings to a gateway over ESP-NOW. Figs.~\\ref{fig:substation}--\\ref{fig:flowchart} are design drawings; the system has not yet been built at field scale.

${figure('fig_substation_schematic.png', 'substation', 'Proposed sub-station: ultrasonic sensor in a field-water tube, solar-charged Li-ion cell, LDO regulator and ESP32 node (design drawing).')}

\\subsection{Gateway and Pump Switching}
The gateway runs the consensus filter and state machine and drives the pump contactor through an optocoupler and pilot relay, isolating mains switchgear from the logic. Interlocks cap a single run at ${config.safety.maxPumpRuntimeMin}~min and enforce a ${config.safety.antiCyclingMin}-min rest between runs.

${figure('fig_gateway_schematic.png', 'gateway', 'Proposed gateway and contactor driver with optocoupler isolation (design drawing).')}

${figure('fig_data_flow_diagram.png', 'dfd', 'Data flow from sensor sampling through consensus filtering to pump actuation.', true)}

\\subsection{Control Logic}
The controller follows six growth stages. AWD is disabled during establishment and flowering, mild AWD ($-10$~cm) is used at panicle initiation, Safe AWD ($-15$~cm) during tillering and grain filling, and the field is drained before harvest. A days-after-drying (DAD) backup trigger re-floods the field if the surface has been dry longer than the stage limit, even when the tube threshold has not been reached.

${figure('fig_decision_flowchart.png', 'flowchart', 'Decision gates and finite-state machine of the controller.', true)}

\\section{Methods}
\\subsection{Level Measurement and Consensus Filter}
Each sensor fires ${config.outlier.samplesPerCycle} pulses per cycle and keeps the median distance. With the sensor at height $H$ above the soil surface,
\\begin{equation}
WL_i = H - \\tilde{d}_i, \\qquad \\tilde{d}_i = \\operatorname{median}\\{d_{i,k}\\}.
\\end{equation}
Readings outside the 15--55~cm range gate are discarded. The default filter takes the median of the valid sensors and rejects any sensor deviating from the central band by more than 3.5~cm. An alternative uses the median absolute deviation (MAD) and the modified $Z$-score~\\cite{iglewicz1993outliers},
\\begin{equation}
M_i = \\frac{0.6745\\,|WL_i - \\tilde{x}|}{\\mathrm{MAD}}, \\qquad \\tilde{x} = \\operatorname{median}\\{WL_i\\},
\\end{equation}
rejecting a sensor when $M_i > 2.2$ and its deviation exceeds 2.5~cm.

\\subsection{Water-Balance Model}
The field is a daily balance of rainfall $P$, irrigation $I$, crop evapotranspiration $ET_c = K_c\\,ET_0$~\\cite{allen1998fao} and seepage plus percolation $S$:
\\begin{equation}
WL_t = WL_{t-1} + P_t + I_t - ET_{c,t} - S_t.
\\end{equation}
Percolation is ${perc}~mm/day under ponding and decreases as the surface dries. The conventional reference uses the same weather, soil and pump, but re-floods to 6~cm whenever ponding falls to 2~cm. Sensor noise, packet loss and outliers come from a seeded random generator, so every run is reproducible.

\\subsection{Energy and Cost}
Pump energy is $E = P_{\\text{in}}\\,t$ with $P_{\\text{in}} = ${pumpKw.toFixed(2)}$~kW for a ${config.pump.hp}~hp pump at ${config.pump.motorEfficiency}\\% motor efficiency; cost uses a tariff of BDT~${config.pump.electricityCost}/kWh.

\\section{Simulation Results}
\\subsection{Seasonal Water and Pumping}
The AWD controller applied ${f1(m.totalAwdWaterMm)}~mm in ${m.totalAwdEvents} events (${f1(m.totalAwdRuntimeHours)}~h of pumping), while continuous flooding applied ${f1(m.totalConvWaterMm)}~mm in ${m.totalConvEvents} events (${f1(m.totalConvRuntimeHours)}~h), a difference of ${f1(m.waterSavedMm)}~mm or ${f1(m.waterSavedPct)}\\% (Fig.~\\ref{fig:hydrology}). Pump energy fell from ${f1(m.pumpEnergyConvKwh)} to ${f1(m.pumpEnergyAwdKwh)}~kWh (${f1(m.energySavedPct)}\\%), worth about BDT~${m.costSavedBdt.toLocaleString()} for the ${config.field.plotAreaM2}~m$^2$ plot.

${figure('fig1_seasonal_hydrology.png', 'hydrology', 'Simulated season: daily rainfall (top) and field water level from four sensors with pump events (bottom).', true)}

${figure('fig2_stage_water_balance.png', 'stage_balance', 'Simulated irrigation by growth stage, AWD controller vs.\\ continuous flooding.')}

\\subsection{Stage Water Supply}
Table~\\ref{tab:stages} compares the simulated supply with a fixed daily allowance per stage from BRRI guidance; this is not a crop-stress model. ${m.allStagesMet ? 'Every stage received at least its reference allowance.' : 'Stages below 100\\% received less than the allowance in the model; whether this would affect yield cannot be judged from the water balance alone.'}

\\begin{table}[t]
\\centering
\\caption{Simulated Water Supply by Growth Stage (AWD Controller)}
\\label{tab:stages}
\\footnotesize
\\begin{tabular}{@{}lrrrrr@{}}
\\toprule
Stage & DAT & Need & Rain & Irrig. & Supply/need \\\\
 & & (mm) & (mm) & (mm) & \\\\
\\midrule
${stageRows}
\\bottomrule
\\end{tabular}
\\end{table}

${figure('fig3_pumping_chronology.png', 'pumping', 'Refill depth and runtime of each simulated pump event.')}

\\subsection{Sensor Consensus}
Of ${m.totalSensorReadings} simulated readings, ${m.totalOutliersRejected} (${f1(m.outlierRejectionRatePct)}\\%) were rejected by the range gate or consensus filter, most often from sensor ${m.mostProblematicSensor}; inter-sensor agreement in the model was $R^2 = ${r2}$. These figures describe the filter's behaviour on synthetic faults, not field accuracy. The only measured accuracy data are from the 2021 lysimeter calibration (Fig.~\\ref{fig:calibration}).

${figure('fig4_sensor_calibration.png', 'calibration', 'Measured: 2021 lysimeter calibration of the ultrasonic reading against a meter scale~\\cite{khan2021prototype}.')}

${figure('fig5_quadrant_heterogeneity.png', 'quadrants', 'Simulated water level in the four field quadrants.')}

\\subsection{Sensitivity}
The default configuration was rerun for ${sensitivity.plantingDates.length} transplanting dates in 2023 and 2024 and percolation rates of ${sensitivity.percolationMmDay.join(', ')}~mm/day, with the DAD trigger on and off (Fig.~\\ref{fig:sensitivity}). With DAD on, savings ranged from ${sOn}; with DAD off, from ${sOff}. The DAD trigger adds protection against drought stress at the cost of part of the saving.

${figure('fig6_sensitivity.png', 'sensitivity', 'Simulated water saving across transplanting dates and percolation rates, with and without the DAD backup trigger.')}

\\section{Discussion}
The simulated saving is at the low end of published field results~\\cite{lampayan2015adoption,carrijo2017rice}. The conventional reference already re-floods to only 6~cm when ponding falls to 2~cm, which is a careful practice; farmers who keep deeper ponding would save more. The DAD backup trigger also re-floods before the tube threshold in many cycles. The controller's main value in this setting is applying the Safe AWD rules consistently without daily visits.

The water-productivity values (${m.waterProductivityConv.toFixed(3)} and ${m.waterProductivityAwd.toFixed(3)}~kg/m$^3$) assume the same yield (${m.grainYieldKgHa.toLocaleString()}~kg/ha) under both regimes, based on the literature~\\cite{carrijo2017rice}, so they restate the water saving rather than add an independent result.

\\section{Limitations and Future Work}
\\begin{itemize}
\\item The four-tube field system has not been deployed; all seasonal results are simulated.
\\item The water balance is a single-bucket daily model with assumed percolation; it does not simulate crop growth, stress or yield.
\\item The 2021 calibration covered a narrow range of water levels; calibration over the full $-20$ to $+10$~cm range is needed.
\\item Sensor faults and packet loss are synthetic and may not reflect real failures such as silted tubes or condensation.
\\item Next step: one Boro season on a replicated plot with manual tube readings, metered pump flow and harvest yield.
\\end{itemize}

\\section{Conclusion}
A multi-sensor Safe AWD controller was designed, its sensing approach was calibrated in a 2021 prototype, and its seasonal behaviour was evaluated with an open simulator driven by ERA5 weather. For the reported configuration the controller saved ${f1(m.waterSavedPct)}\\% of irrigation water and ${f1(m.energySavedPct)}\\% of pumping energy relative to simulated continuous flooding, and savings ranged from ${sOn} across planting dates and soils with the backup trigger enabled. A field season is required before these figures can be treated as performance claims.

\\bibliographystyle{IEEEtran}
\\bibliography{references}

\\end{document}
`;
}
