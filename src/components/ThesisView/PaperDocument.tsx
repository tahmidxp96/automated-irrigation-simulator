import React from 'react';
import type { SimulationSummaryMetrics as SimulationMetrics, SimulatorConfig } from '../../types';
import { MathView } from './MathView';
import sensitivity from '../../data/sensitivitySummary.json';

interface PaperDocumentProps {
  metrics: SimulationMetrics;
  config: SimulatorConfig;
  isTwoColumn: boolean;
}

const fig = (name: string) => `${import.meta.env.BASE_URL}figures/${name}`;

const H2: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-sm font-bold text-black uppercase tracking-wider border-b border-black pb-1 font-serif mt-6">{children}</h2>
);
const H3: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">{children}</h3>
);
const P: React.FC<{ children: React.ReactNode }> = ({ children }) => <p className="text-justify">{children}</p>;

const Figure: React.FC<{ src: string; alt: string; num: number; children: React.ReactNode }> = ({ src, alt, num, children }) => (
  <figure className="my-6 bg-white p-2 rounded-lg border border-neutral-300 text-center space-y-2 shadow-sm">
    <img src={src} alt={alt} loading="lazy" className="w-full h-auto max-h-[460px] object-contain mx-auto" />
    <figcaption className="text-xs text-neutral-900 text-justify px-2 leading-relaxed font-serif pt-1 border-t border-neutral-200">
      <strong className="text-black font-bold">Fig. {num}.</strong> {children}
    </figcaption>
  </figure>
);

const REFERENCES = [
  'R. G. Allen, L. S. Pereira, D. Raes, and M. Smith, Crop Evapotranspiration: Guidelines for Computing Crop Water Requirements, FAO Irrigation and Drainage Paper 56. Rome: FAO, 1998.',
  'B. A. M. Bouman and T. P. Tuong, “Field water management to save water and increase its productivity in irrigated lowland rice,” Agricultural Water Management, vol. 49, no. 1, pp. 11–30, 2001.',
  'R. M. Lampayan, R. M. Rejesus, G. R. Singleton, and B. A. M. Bouman, “Adoption and economics of alternate wetting and drying water management for irrigated lowland rice,” Field Crops Research, vol. 170, pp. 95–108, 2015.',
  'D. R. Carrijo, M. E. Lundy, and B. A. Linquist, “Rice yields and water use under alternate wetting and drying irrigation: A meta-analysis,” Field Crops Research, vol. 203, pp. 173–180, 2017.',
  'T. P. Tuong, B. A. M. Bouman, and M. Mortimer, “More rice, less water: Integrated approaches for increasing water productivity in irrigated rice-based systems in Asia,” Plant Production Science, vol. 8, no. 3, pp. 231–241, 2005.',
  'B. A. Linquist et al., “Reducing greenhouse gas emissions, water use, and grain arsenic levels in rice systems,” Global Change Biology, vol. 21, no. 1, pp. 407–417, 2015.',
  'H. Hersbach et al., “The ERA5 global reanalysis,” Quarterly Journal of the Royal Meteorological Society, vol. 146, no. 730, pp. 1999–2049, 2020.',
  'B. Iglewicz and D. C. Hoaglin, How to Detect and Handle Outliers. Milwaukee, WI: ASQC Quality Press, 1993.',
  'D. Masseroni et al., “Evaluating performances of the first automatic system for paddy irrigation in Europe,” Agricultural Water Management, vol. 201, pp. 58–69, 2018.',
  'M. T. H. Khan, “Design and development of an automated irrigation system for rice field,” B.Sc. project report, Dept. of Farm Power and Machinery, Bangladesh Agricultural University, Mymensingh, 2021.',
];

export const PaperDocument: React.FC<PaperDocumentProps> = ({ metrics: m, config, isTwoColumn }) => {
  const pumpKw = (config.pump.hp * 0.746) / (config.pump.motorEfficiency / 100);
  const perc = config.field.percolationMmDay ?? 1.6;
  const dadOn = config.safety.dadTriggerEnabled ?? true;
  const r2 = Number.isFinite(m.sensorAgreementR2) ? m.sensorAgreementR2.toFixed(2) : 'n/a';

  return (
    <>
      <header className="border-b-2 border-black pb-4 text-center space-y-2.5 font-serif">
        <div className="text-xs uppercase tracking-widest text-amber-800 font-sans border border-amber-300 bg-amber-50 rounded py-1.5">
          Simulation study · seasonal results below are model outputs, not field measurements
        </div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-black tracking-tight leading-snug max-w-4xl mx-auto pt-1 font-serif">
          Design, Prototype Calibration and Simulation-Based Evaluation of a Multi-Sensor Controller for Safe Alternate Wetting and Drying in Boro Rice
        </h1>
        <div className="text-sm font-semibold text-neutral-900 pt-1">Md. Tahmid Hassan Khan</div>
        <div className="text-xs text-neutral-700 max-w-2xl mx-auto leading-relaxed italic">
          Department of Farm Power and Machinery, Bangladesh Agricultural University, Mymensingh-2202, Bangladesh
        </div>
        <div className="text-xs text-neutral-500 font-sans pt-1">
          Working draft generated from the simulator. Numbers update with the current configuration (transplanting {config.field.transplantingDate}, percolation {perc} mm/day, DAD backup trigger {dadOn ? 'on' : 'off'}).
        </div>
      </header>

      <div className={`space-y-7 text-sm leading-relaxed text-neutral-900 ${isTwoColumn ? 'lg:columns-2 lg:gap-8' : ''}`}>
        <section id="abstract" className="space-y-2 text-justify text-xs sm:text-[13px] leading-relaxed border-b border-neutral-300 pb-5">
          <p>
            <strong className="font-bold text-black"><em>Abstract</em>—</strong>
            Alternate wetting and drying (AWD) can reduce irrigation water in Boro rice, but adoption is limited by the need to inspect field-water tubes by hand. This paper describes a controller that reads four ultrasonic sensors mounted over perforated field-water tubes, rejects faulty readings with a median and modified Z-score consensus, and switches the pump through a stage-aware finite-state machine. A 2021 laboratory prototype established the sensing approach in a lysimeter [10]. The seasonal behaviour of the proposed field-scale controller was then evaluated in simulation, driving a daily water-balance model with ERA5 reanalysis weather for Mymensingh [7]. For the current configuration, the simulated AWD controller applied {m.totalAwdWaterMm.toFixed(1)} mm against {m.totalConvWaterMm.toFixed(1)} mm for simulated continuous flooding, a saving of {m.waterSavedPct.toFixed(1)}% ({m.waterSavedMm.toFixed(1)} mm), with {m.totalAwdEvents} pump events and {m.energySavedPct.toFixed(1)}% less pumping energy. Across {sensitivity.dadOn.runs} runs varying planting date and percolation rate, savings ranged from {sensitivity.dadOn.minPct.toFixed(1)}% to {sensitivity.dadOn.maxPct.toFixed(1)}% with the days-after-drying backup trigger enabled, and from {sensitivity.dadOff.minPct.toFixed(1)}% to {sensitivity.dadOff.maxPct.toFixed(1)}% without it. Grain yield was not measured or simulated. A field season with the four-tube system is required to confirm these results.
          </p>
          <p className="pt-1">
            <strong className="font-bold text-black"><em>Index Terms</em>—</strong>
            Alternate wetting and drying, Boro rice, ultrasonic level sensing, outlier rejection, irrigation automation, simulation.
          </p>
        </section>

        <section id="sec1" className="space-y-3">
          <H2>I. Introduction</H2>
          <P>
            Boro rice in Bangladesh is grown in the dry season and depends on groundwater pumped from shallow and deep tubewells. Continuous ponding wastes water to seepage and percolation [2], [5]. Safe AWD lets the perched water table fall to 15 cm below the soil surface before re-flooding, and field studies report water savings of roughly 15–30% with little or no yield loss when the threshold is respected [3], [4]. In practice the farmer must check a field-water tube every day, which is the main barrier to adoption [3]. AWD can also reduce methane emissions [6].
          </P>
          <P>
            Automatic paddy irrigation has been demonstrated elsewhere [9], but low-cost systems for smallholder Boro fields remain rare. This work makes three contributions: (1) a controller design with four tube-mounted ultrasonic sensors and a consensus filter that tolerates one faulty sensor; (2) a calibration of the sensing approach from the 2021 prototype [10]; and (3) an open, reproducible simulator that estimates seasonal water, energy and pumping behaviour of the controller and compares it with continuous flooding under the same weather and soil assumptions.
          </P>
        </section>

        <section id="sec2" className="space-y-5">
          <H2>II. System Design</H2>
          <H3>A. Prototype and proposed field system</H3>
          <P>
            The 2021 prototype used an ESP32 microcontroller, downward-facing ultrasonic sensors, a relay and a small pump, and was tested in a lysimeter at BINA, Mymensingh [10]. The proposed field system extends this to four sub-stations, one per field quadrant. Each sub-station holds an ultrasonic sensor in the cap of a perforated PVC field-water tube, which shields the measurement from canopy echoes and surface ripples, and sends readings to a gateway over ESP-NOW. Figures 1–4 are design drawings for the proposed system; it has not yet been built at field scale.
          </P>
          <Figure src={fig('fig_substation_schematic.svg')} alt="Sub-station schematic" num={1}>
            Proposed sub-station: ultrasonic sensor in a field-water tube, solar-charged Li-ion cell with protection, LDO regulator and ESP32 node (design drawing).
          </Figure>
          <H3>B. Gateway and pump switching</H3>
          <P>
            The gateway runs the consensus filter and state machine and drives the pump contactor through an optocoupler and pilot relay, so that mains-voltage switchgear is isolated from the logic. Safety interlocks cap a single pump run at {config.safety.maxPumpRuntimeMin} min and enforce a {config.safety.antiCyclingMin}-min rest between runs.
          </P>
          <Figure src={fig('fig_gateway_schematic.svg')} alt="Gateway schematic" num={2}>
            Proposed gateway and contactor driver with optocoupler isolation (design drawing).
          </Figure>
          <Figure src={fig('fig_data_flow_diagram.svg')} alt="Data flow diagram" num={3}>
            Data flow from sensor sampling through consensus filtering to pump actuation.
          </Figure>
          <H3>C. Control logic</H3>
          <P>
            The controller follows six growth stages. AWD is disabled during establishment and flowering, mild AWD (−10 cm) is used at panicle initiation, Safe AWD (−15 cm) during tillering and grain filling, and the field is drained before harvest. A days-after-drying (DAD) backup trigger re-floods the field if the surface has been dry for longer than the stage limit even when the tube threshold has not been reached. The DAD trigger is {dadOn ? 'enabled' : 'disabled'} in the current run.
          </P>
          <Figure src={fig('fig_decision_flowchart.svg')} alt="Decision flowchart" num={4}>
            Decision gates and finite-state machine of the controller.
          </Figure>
        </section>

        <section id="sec3" className="space-y-4">
          <H2>III. Methods</H2>
          <H3>A. Level measurement and consensus filter</H3>
          <P>
            Each sensor fires {config.outlier.samplesPerCycle} pulses per cycle and the median distance is kept. With the sensor mounted at height <MathView math="H" /> above the soil surface, the water level relative to the surface is
          </P>
          <MathView math="WL_i = H - \tilde{d}_i, \qquad \tilde{d}_i = \operatorname{median}\{d_{i,k}\}" block eqNum={1} />
          <P>
            Readings outside the 15–55 cm range gate are discarded. The default filter then takes the median of the valid sensors and rejects any sensor that deviates from the central band by more than 3.5 cm. An alternative robust option uses the median absolute deviation (MAD) and the modified Z-score [8], rejecting a sensor when <MathView math="M_i > 2.2" /> and its deviation exceeds 2.5 cm. The current run uses the {config.outlier.method} method.
          </P>
          <MathView math="M_i = \frac{0.6745\,|WL_i - \tilde{x}|}{\mathrm{MAD}}, \qquad \tilde{x} = \operatorname{median}\{WL_i\}" block eqNum={2} />
          <H3>B. Water-balance model</H3>
          <P>
            The field is represented by a daily balance of rainfall <MathView math="P" />, irrigation <MathView math="I" />, crop evapotranspiration <MathView math="ET_c = K_c\,ET_0" /> from FAO-56 [1] and seepage plus percolation <MathView math="S" />:
          </P>
          <MathView math="WL_t = WL_{t-1} + P_t + I_t - ET_{c,t} - S_t" block eqNum={3} />
          <P>
            Percolation is {perc} mm/day under ponding and decreases as the surface dries. The conventional reference uses the same weather, soil and pump, but re-floods to 6 cm whenever ponding falls to 2 cm. Sensor noise, packet loss and outliers are generated with a seeded random generator, so every run is reproducible.
          </P>
          <H3>C. Energy and cost</H3>
          <P>
            Pump energy is the input power multiplied by runtime, <MathView math="E = P_{\text{in}}\,t" />, with <MathView math={`P_{\\text{in}} = ${pumpKw.toFixed(2)}`} /> kW for a {config.pump.hp} hp pump at {config.pump.motorEfficiency}% motor efficiency, and cost uses a tariff of BDT {config.pump.electricityCost}/kWh.
          </P>
        </section>

        <section id="sec4" className="space-y-6">
          <H2>IV. Simulation Results</H2>
          <H3>A. Seasonal water and pumping</H3>
          <P>
            Figure 5 shows the simulated season. The AWD controller applied {m.totalAwdWaterMm.toFixed(1)} mm in {m.totalAwdEvents} events ({m.totalAwdRuntimeHours.toFixed(1)} h of pumping), while continuous flooding applied {m.totalConvWaterMm.toFixed(1)} mm in {m.totalConvEvents} events ({m.totalConvRuntimeHours.toFixed(1)} h). The difference is {m.waterSavedMm.toFixed(1)} mm or {m.waterSavedPct.toFixed(1)}%. Pump energy fell from {m.pumpEnergyConvKwh.toFixed(1)} to {m.pumpEnergyAwdKwh.toFixed(1)} kWh ({m.energySavedPct.toFixed(1)}%), worth about BDT {m.costSavedBdt.toLocaleString()} for the {config.field.plotAreaM2} m² plot.
          </P>
          <Figure src={fig('fig1_seasonal_hydrology.png')} alt="Seasonal hydrology" num={5}>
            Simulated season: daily rainfall (top) and the field water level from the four sensors with pump events (bottom).
          </Figure>
          <Figure src={fig('fig2_stage_water_balance.png')} alt="Stage water balance" num={6}>
            Simulated irrigation by growth stage for the AWD controller and continuous flooding.
          </Figure>

          <H3>B. Stage water supply</H3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse font-serif">
              <caption className="text-xs text-left pb-1"><strong>Table I.</strong> Simulated water supply by growth stage (AWD controller).</caption>
              <thead>
                <tr className="border-y border-black">
                  <th className="text-left py-1 pr-2">Stage</th>
                  <th className="text-right px-2">DAT</th>
                  <th className="text-right px-2">Reference need (mm)</th>
                  <th className="text-right px-2">Rain (mm)</th>
                  <th className="text-right px-2">Irrigation (mm)</th>
                  <th className="text-right pl-2">Supply / need</th>
                </tr>
              </thead>
              <tbody>
                {m.stageWaterFulfillments.map((s) => (
                  <tr key={s.stageId} className="border-b border-neutral-200">
                    <td className="py-1 pr-2">{s.stageName}</td>
                    <td className="text-right px-2">{s.datStart}–{s.datEnd}</td>
                    <td className="text-right px-2">{s.requiredWaterMm.toFixed(0)}</td>
                    <td className="text-right px-2">{s.rainfallMm.toFixed(1)}</td>
                    <td className="text-right px-2">{s.irrigationAwdMm.toFixed(1)}</td>
                    <td className="text-right pl-2">{s.fulfillmentPct.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <P>
            The reference need is a fixed daily allowance per stage taken from BRRI guidance; it is not a crop-stress model. {m.allStagesMet ? 'Every stage received at least its reference allowance.' : 'Stages below 100% received less than the allowance in the model; whether this would affect yield cannot be judged from the water balance alone.'}
          </P>
          <Figure src={fig('fig3_pumping_chronology.png')} alt="Pumping chronology" num={7}>
            Simulated pump events: refill depth and runtime for each event.
          </Figure>

          <H3>C. Sensor consensus</H3>
          <P>
            Of {m.totalSensorReadings} simulated sensor readings, {m.totalOutliersRejected} ({m.outlierRejectionRatePct.toFixed(1)}%) were rejected by the range gate or the consensus filter, most often from sensor {m.mostProblematicSensor}. The agreement between sensors in the model was R² = {r2}. These figures describe the filter's behaviour on synthetic faults; they are not a field accuracy result. The only measured accuracy data are from the 2021 lysimeter calibration [10] (Fig. 8).
          </P>
          <Figure src={fig('fig4_sensor_calibration.png')} alt="Sensor calibration" num={8}>
            Measured: 2021 lysimeter calibration of the ultrasonic reading against a meter scale [10].
          </Figure>
          <Figure src={fig('fig5_quadrant_heterogeneity.png')} alt="Quadrant heterogeneity" num={9}>
            Simulated water level in the four quadrants.
          </Figure>

          <H3>D. Sensitivity</H3>
          <P>
            Because one season and one soil cannot represent the region, the default configuration was rerun for {sensitivity.plantingDates.length} transplanting dates in 2023 and 2024 and percolation rates of {sensitivity.percolationMmDay.join(', ')} mm/day, with the DAD trigger on and off (Fig. 10). With DAD on, savings ranged from {sensitivity.dadOn.minPct.toFixed(1)}% to {sensitivity.dadOn.maxPct.toFixed(1)}%; with DAD off, from {sensitivity.dadOff.minPct.toFixed(1)}% to {sensitivity.dadOff.maxPct.toFixed(1)}%. The DAD trigger buys extra protection against drought stress at the cost of part of the saving.
          </P>
          <Figure src={fig('fig6_sensitivity.png')} alt="Sensitivity analysis" num={10}>
            Simulated water saving across transplanting dates and percolation rates, with and without the DAD backup trigger.
          </Figure>
        </section>

        <section id="sec5" className="space-y-4">
          <H2>V. Discussion</H2>
          <P>
            The simulated saving is at the low end of published field results for AWD [3], [4]. Two features of the model explain much of this. First, the conventional reference re-floods to only 6 cm when ponding falls to 2 cm, which is already a fairly careful practice; farmers who keep deeper ponding would save more. Second, the DAD backup trigger re-floods the field before the tube threshold is reached in many cycles. The controller's main value in this setting is that it applies the Safe AWD rules consistently without daily visits, and the sensitivity range shows how site conditions change the outcome.
          </P>
          <P>
            The water-productivity figures in the dashboard ({m.waterProductivityConv.toFixed(3)} and {m.waterProductivityAwd.toFixed(3)} kg/m³) assume the same yield ({m.grainYieldKgHa.toLocaleString()} kg/ha) under both regimes, based on the literature [4]. They are therefore a restatement of the water saving rather than an independent result.
          </P>
        </section>

        <section id="sec6" className="space-y-3">
          <H2>VI. Limitations and Future Work</H2>
          <ul className="list-disc pl-5 space-y-1.5 text-justify">
            <li>The four-tube field system has not been deployed. All seasonal results are simulated.</li>
            <li>The water balance is a single-bucket daily model with assumed percolation; it does not simulate crop growth, stress or yield.</li>
            <li>The 2021 calibration covered a narrow range of water levels; calibration across the full −20 to +10 cm operating range is needed.</li>
            <li>Sensor faults and packet loss are synthetic and may not reflect real failure modes such as silted tubes or condensation.</li>
            <li>Next step: one Boro season on a replicated plot with manual tube readings, metered pump flow and harvest yield.</li>
          </ul>
        </section>

        <section id="sec7" className="space-y-3">
          <H2>VII. Conclusion</H2>
          <P>
            A multi-sensor Safe AWD controller was designed, its sensing approach was calibrated in a 2021 prototype, and its seasonal behaviour was evaluated with an open simulator driven by ERA5 weather. For the current configuration the controller saved {m.waterSavedPct.toFixed(1)}% of irrigation water and {m.energySavedPct.toFixed(1)}% of pumping energy relative to simulated continuous flooding, and savings ranged from {sensitivity.dadOn.minPct.toFixed(1)}% to {sensitivity.dadOn.maxPct.toFixed(1)}% across planting dates and soils with the backup trigger enabled. A field season is required before these figures can be treated as performance claims.
          </P>
        </section>

        <section id="references" className="space-y-3 border-t-2 border-black pt-6">
          <h2 className="text-base font-bold text-black uppercase tracking-wider font-serif pb-1.5">References</h2>
          <ol className="space-y-2 text-xs font-serif text-neutral-900">
            {REFERENCES.map((r, i) => (
              <li key={i}>[{i + 1}] {r}</li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
};
