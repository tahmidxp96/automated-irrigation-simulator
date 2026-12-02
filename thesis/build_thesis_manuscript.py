"""
Thesis manuscript generator (.docx)

Builds the thesis from:
  * simulation_data.json  - simulator output and sensitivity runs (npm run thesis:data)
  * figures and equation images made by generate_figures.py / render_equations.py
  * the 14 real calibration observations from the 2021 BINA lysimeter prototype

Every seasonal number in the text is read from simulation_data.json, so the prose,
tables and figures always agree. Seasonal results are simulation results and are
labelled as such throughout.

Run from this folder:  python3 build_thesis_manuscript.py
"""

import json
import os

import numpy as np
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image

DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT = os.path.join(DIR, "output", "Thesis_Automated_AWD_Irrigation_Khan.docx")

with open(os.path.join(DIR, "simulation_data.json")) as f:
    data = json.load(f)

records = data["records"]
events = data["awdEvents"]
conv_events = data["convEvents"]
m = data["metrics"]
cfg = data["config"]
sens = data["sensitivity"]

AUTHOR = "Md. Tahmid Hassan Khan"
BODY_PT = 12
LINE_SPACING = 1.5

# ---------------------------------------------------------------------------
# Derived numbers (all from simulation_data.json)
# ---------------------------------------------------------------------------
season_days = cfg["field"]["growthDurationDays"]
plot_area = cfg["field"]["plotAreaM2"]
start_date = records[0]["dateStr"]
end_date = records[-1]["dateStr"]
rain_total = sum(r["rainfallMm"] for r in records)
ha_factor = 10000 / plot_area
cost_saved_ha = round(m["costSavedBdt"] * ha_factor)
energy_saved_ha = m["energySavedKwh"] * ha_factor
runtimes = [e["runtimeMinutes"] for e in events]
watchdog = cfg["safety"]["maxPumpRuntimeMin"]
capped_events = sum(1 for r in runtimes if r >= watchdog - 0.05)
pump_kw = cfg["pump"]["hp"] * 0.746 / (cfg["pump"]["motorEfficiency"] / 100)


def sens_values(dad, perc=None):
    return [r["waterSavedPct"] for r in sens
            if r["dadTriggerEnabled"] == dad and (perc is None or r["percolationMmDay"] == perc)]


base_perc = cfg["field"].get("percolationMmDay", 1.6)
dad_on_base = sens_values(True, base_perc)
dad_off_base = sens_values(False, base_perc)
dad_on_all = sens_values(True)
dad_off_all = sens_values(False)
planting_dates = sorted({r["plantingDate"] for r in sens})
percs = sorted({r["percolationMmDay"] for r in sens})

# Real calibration data (2021 report, Appendix 1)
cal_sensor = [4.00, 3.71, 3.84, 3.60, 3.76, 3.71, 3.64, 3.81, 3.79, 3.72, 3.47, 3.05, 3.24, 3.26]
cal_scale = [4.10, 3.60, 3.80, 3.40, 3.90, 3.90, 3.30, 3.80, 3.60, 3.60, 3.50, 2.90, 3.30, 3.30]
cs, cm_ = np.array(cal_sensor), np.array(cal_scale)
cal_acc = 100 - np.abs(cs - cm_) / cm_ * 100
cal_r2 = float(np.corrcoef(cm_, cs)[0, 1] ** 2)
cal_rmse = float(np.sqrt(np.mean((cs - cm_) ** 2)))
cal_bias = float(np.mean(cs - cm_))
cal_fit = np.polyfit(cm_, cs, 1)


def f1(x):
    return f"{x:,.1f}"


def pct_range(vals):
    return f"{min(vals):.1f}% to {max(vals):.1f}%"


# ---------------------------------------------------------------------------
# References: only works cited in the text are listed (author-year style)
# ---------------------------------------------------------------------------
REFS = {
    "allen1998": ("Allen et al., 1998", "Allen, R. G., Pereira, L. S., Raes, D., & Smith, M. (1998). Crop evapotranspiration: Guidelines for computing crop water requirements (FAO Irrigation and Drainage Paper 56). Food and Agriculture Organization of the United Nations, Rome."),
    "bouman2001": ("Bouman & Tuong, 2001", "Bouman, B. A. M., & Tuong, T. P. (2001). Field water management to save water and increase its productivity in irrigated lowland rice. Agricultural Water Management, 49(1), 11–30."),
    "bouman2007": ("Bouman et al., 2007", "Bouman, B. A. M., Lampayan, R. M., & Tuong, T. P. (2007). Water management in irrigated rice: Coping with water scarcity. International Rice Research Institute, Los Baños, Philippines."),
    "tuong2005": ("Tuong et al., 2005", "Tuong, T. P., Bouman, B. A. M., & Mortimer, M. (2005). More rice, less water: Integrated approaches for increasing water productivity in irrigated rice-based systems in Asia. Plant Production Science, 8(3), 231–241."),
    "lampayan2015": ("Lampayan et al., 2015", "Lampayan, R. M., Rejesus, R. M., Singleton, G. R., & Bouman, B. A. M. (2015). Adoption and economics of alternate wetting and drying water management for irrigated lowland rice. Field Crops Research, 170, 95–108."),
    "carrijo2017": ("Carrijo et al., 2017", "Carrijo, D. R., Lundy, M. E., & Linquist, B. A. (2017). Rice yields and water use under alternate wetting and drying irrigation: A meta-analysis. Field Crops Research, 203, 173–180."),
    "linquist2015": ("Linquist et al., 2015", "Linquist, B. A., Anders, M. M., Adviento-Borbe, M. A. A., Chaney, R. L., Nalley, L. L., da Rosa, E. F. F., & van Kessel, C. (2015). Reducing greenhouse gas emissions, water use, and grain arsenic levels in rice systems. Global Change Biology, 21(1), 407–417."),
    "ipcc2019": ("IPCC, 2019", "IPCC. (2019). 2019 Refinement to the 2006 IPCC Guidelines for National Greenhouse Gas Inventories, Volume 4: Agriculture, Forestry and Other Land Use. Intergovernmental Panel on Climate Change, Geneva."),
    "hersbach2020": ("Hersbach et al., 2020", "Hersbach, H., Bell, B., Berrisford, P., et al. (2020). The ERA5 global reanalysis. Quarterly Journal of the Royal Meteorological Society, 146(730), 1999–2049."),
    "iglewicz1993": ("Iglewicz & Hoaglin, 1993", "Iglewicz, B., & Hoaglin, D. C. (1993). How to detect and handle outliers. ASQC Quality Press, Milwaukee, WI."),
    "rousseeuw1993": ("Rousseeuw & Croux, 1993", "Rousseeuw, P. J., & Croux, C. (1993). Alternatives to the median absolute deviation. Journal of the American Statistical Association, 88(424), 1273–1283."),
    "masseroni2018": ("Masseroni et al., 2018", "Masseroni, D., Moller, P., Tyrell, R., Romani, M., Lasagna, A., Sali, G., Facchi, A., & Gandolfi, C. (2018). Evaluating performances of the first automatic system for paddy irrigation in Europe. Agricultural Water Management, 201, 58–69."),
    "kabir2015": ("Kabir et al., 2015", "Kabir, M. S., Salam, M. U., Chowdhury, A., Rahman, N. M. F., Iftekharuddaula, K. M., Rahman, M. S., et al. (2015). Rice vision for Bangladesh: 2050 and beyond. Bangladesh Rice Journal, 19(2), 1–18."),
    "khan2021": ("Khan, 2021", "Khan, M. T. H. (2021). Design and development of an automated irrigation system for rice field (B.Sc. project report). Department of Farm Power and Machinery, Bangladesh Agricultural University, Mymensingh."),
    "khan2025": ("Khan et al., 2025", "Khan, M. T. H., Islam, M. A., Mamun, M. R. A., Upoma, S. M., & Ashik-E-Rabbani, M. (2025). Automated irrigation for rice fields: A sustainable solution for efficient water management [Poster]. 1st International Conference on Agricultural Machinery and Bioresource Engineering (ICAMBE 2025), Bangladesh Agricultural University, Mymensingh."),
}
cited = []


def cite(*keys, prefix=""):
    """Return an author-year citation such as (Bouman & Tuong, 2001; Tuong et al., 2005)."""
    for k in keys:
        if k not in REFS:
            raise KeyError(k)
        if k not in cited:
            cited.append(k)
    return "(" + prefix + "; ".join(REFS[k][0] for k in keys) + ")"


# ---------------------------------------------------------------------------
# Document setup and helpers
# ---------------------------------------------------------------------------
doc = Document()

styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Times New Roman"
normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
normal.font.size = Pt(BODY_PT)
normal.paragraph_format.line_spacing = LINE_SPACING
normal.paragraph_format.space_after = Pt(6)

for name, size, before, after in (("Heading 1", 14, 0, 12), ("Heading 2", 12, 12, 6), ("Heading 3", 12, 8, 4)):
    st = styles[name]
    st.font.name = "Times New Roman"
    rfonts = st.element.rPr.rFonts
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if rfonts.get(qn(attr)) is not None:
            del rfonts.attrib[qn(attr)]
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), "Times New Roman")
    st.font.size = Pt(size)
    st.font.bold = True
    st.font.italic = name == "Heading 3"
    st.font.color.rgb = RGBColor(0, 0, 0)
    st.paragraph_format.space_before = Pt(before)
    st.paragraph_format.space_after = Pt(after)
    st.paragraph_format.keep_with_next = True
    st.paragraph_format.line_spacing = 1.15

for name in ("Figure Caption", "Table Caption"):
    st = styles.add_style(name, 1)
    st.base_style = normal
    st.font.size = Pt(10)
    st.font.bold = name == "Table Caption"
    st.font.italic = name == "Figure Caption"
    st.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    st.paragraph_format.line_spacing = 1.15
    st.paragraph_format.space_before = Pt(4)
    st.paragraph_format.space_after = Pt(10)

sec = doc.sections[0]
sec.page_height, sec.page_width = Inches(11.69), Inches(8.27)  # A4
sec.left_margin = Inches(1.5)  # binding margin
sec.right_margin = sec.top_margin = sec.bottom_margin = Inches(1.0)
TEXT_WIDTH_IN = 8.27 - 1.5 - 1.0


def add_field(paragraph, instr):
    """Insert a Word field (PAGE, TOC, ...). Word fills it when fields are updated."""
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr_el = OxmlElement("w:instrText")
    instr_el.set(qn("xml:space"), "preserve")
    instr_el.text = instr
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    placeholder = OxmlElement("w:t")
    placeholder.text = "Right-click and choose Update Field." if instr.startswith("TOC") else "1"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    for el in (fld_begin, instr_el, fld_sep, placeholder, fld_end):
        run._r.append(el)


def set_page_numbering(section, fmt, start=None):
    pg = section._sectPr.find(qn("w:pgNumType"))
    if pg is None:
        pg = OxmlElement("w:pgNumType")
        section._sectPr.append(pg)
    pg.set(qn("w:fmt"), fmt)
    if start is not None:
        pg.set(qn("w:start"), str(start))


def footer_page_number(section):
    section.footer.is_linked_to_previous = False
    p = section.footer.paragraphs[0]
    p.text = ""
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_field(p, "PAGE")


footer_page_number(sec)
set_page_numbering(sec, "lowerRoman", 1)


def add_runs(p, text, size=None, italic=False):
    """Add text to a paragraph, rendering **bold** segments as bold runs (no literal asterisks)."""
    parts = text.split("**")
    for i, part in enumerate(parts):
        if not part:
            continue
        r = p.add_run(part)
        r.bold = i % 2 == 1
        r.italic = italic
        if size:
            r.font.size = Pt(size)


def para(text, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=None, italic=False, space_after=6, indent_first=False):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    if indent_first:
        p.paragraph_format.first_line_indent = Inches(0.3)
    add_runs(p, text, size=size, italic=italic)
    return p


def bullets(items, numbered=False):
    style = "List Number" if numbered else "List Bullet"
    for it in items:
        p = doc.add_paragraph(style=style)
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.space_after = Pt(3)
        add_runs(p, it)


def h1(text, new_page=True):
    if new_page and len(doc.paragraphs) > 0:
        doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
    return doc.add_heading(text, level=1)


def h2(text):
    return doc.add_heading(text, level=2)


chapter = {"n": 0, "fig": 0, "tab": 0}


def start_chapter(num, title):
    chapter.update(n=num, fig=0, tab=0)
    return h1(f"CHAPTER {num}\n{title.upper()}")


def fig_label():
    chapter["fig"] += 1
    return f"Figure {chapter['n']}.{chapter['fig']}"


def tab_label():
    if chapter["n"] == 0:  # front matter tables are not numbered
        return None
    chapter["tab"] += 1
    return f"Table {chapter['n']}.{chapter['tab']}"


def figure(path, caption, width_in=TEXT_WIDTH_IN):
    label = fig_label()
    full = os.path.join(DIR, path)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next = True
    p.paragraph_format.line_spacing = 1.0
    p.add_run().add_picture(full, width=Inches(width_in))
    doc.add_paragraph(f"{label}: {caption}", style="Figure Caption")
    return label


def table(headers, rows, caption, col_widths=None, font_pt=9):
    label = tab_label()
    cap = f"{label}: {caption}" if label else caption
    doc.add_paragraph(cap, style="Table Caption" if label else "Normal").paragraph_format.keep_with_next = True
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = ""
        r = c.paragraphs[0].add_run(h)
        r.bold = True
        r.font.size = Pt(font_pt)
        c._tc.get_or_add_tcPr().append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="E7E6E6"/>'))
    # repeat header row on each page
    trPr = t.rows[0]._tr.get_or_add_trPr()
    hdr = OxmlElement("w:tblHeader")
    hdr.set(qn("w:val"), "true")
    trPr.append(hdr)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            r = cells[i].paragraphs[0].add_run(str(v))
            r.font.size = Pt(font_pt)
    for row in t.rows:
        for i, c in enumerate(row.cells):
            c.paragraphs[0].paragraph_format.line_spacing = 1.0
            c.paragraphs[0].paragraph_format.space_after = Pt(0)
            if col_widths:
                c.width = Inches(col_widths[i])
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return label


def equation(eq_id):
    """Centred equation image with its number right-aligned, using tab stops (no layout table)."""
    num = eq_id.replace("eq_", "").replace("_", ".")
    img = os.path.join(DIR, "eq_images", f"{eq_id}.png")
    with Image.open(img) as im:
        w_px, _ = im.size
    w_in = min(TEXT_WIDTH_IN - 1.2, w_px / 300.0 * 0.75)
    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(8)
    stops = p.paragraph_format.tab_stops
    stops.add_tab_stop(Inches(TEXT_WIDTH_IN / 2), WD_TAB_ALIGNMENT.CENTER)
    stops.add_tab_stop(Inches(TEXT_WIDTH_IN), WD_TAB_ALIGNMENT.RIGHT)
    p.add_run("\t")
    p.add_run().add_picture(img, width=Inches(w_in))
    p.add_run(f"\t({num})")
    return num


def toc(title, instr):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(title)
    r.bold = True
    r.font.size = Pt(14)
    add_field(doc.add_paragraph(), instr)


# Ask Word to refresh the TOC, list fields and page numbers when the file is opened
settings = doc.settings.element
upd = OxmlElement("w:updateFields")
upd.set(qn("w:val"), "true")
settings.append(upd)

# ===========================================================================
# FRONT MATTER (roman page numbers)
# ===========================================================================
for line, size, bold, after in (
    ("DESIGN, PROTOTYPE CALIBRATION AND SIMULATION-BASED EVALUATION OF A MULTI-SENSOR AUTOMATED ALTERNATE WETTING AND DRYING IRRIGATION CONTROLLER FOR BORO RICE (BRRI DHAN29) IN BANGLADESH", 16, True, 36),
    ("A THESIS", 12, True, 6),
    ("BY", 12, False, 6),
    (AUTHOR.upper(), 13, True, 6),
    ("Registration No. 46737", 12, False, 36),
    ("Submitted to the Department of Farm Power and Machinery,\nBangladesh Agricultural University, Mymensingh,\nin partial fulfilment of the requirements for the degree of", 12, False, 12),
    ("MASTER OF SCIENCE (M.S.)\nIN\nFARM POWER AND MACHINERY", 12, True, 48),
    ("DEPARTMENT OF FARM POWER AND MACHINERY\nBANGLADESH AGRICULTURAL UNIVERSITY\nMYMENSINGH-2202", 12, True, 12),
    ("[Month, Year of submission]", 12, False, 0),
):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.15
    r = p.add_run(line)
    r.bold = bold
    r.font.size = Pt(size)

para("Note for the author: confirm the degree name, supervisor names and submission date against the Faculty's thesis guide before submission. Bracketed text marks information only the author can supply.",
     align=WD_ALIGN_PARAGRAPH.CENTER, size=9, italic=True)

h1("DECLARATION")
para(f"I hereby declare that the work presented in this thesis is my own. The 2021 prototype and its sensor calibration were carried out by me at the BINA lysimeter facility, Mymensingh {cite('khan2021')}. The seasonal irrigation results in Chapters 4 and 5 were produced with the simulation software described in Chapter 3 and are reported as simulation results. This thesis has not been submitted elsewhere for any degree.")
para("\n\n[Signature]\n" + AUTHOR + "\n[Date]", align=WD_ALIGN_PARAGRAPH.LEFT)

h1("CERTIFICATE OF THE SUPERVISOR")
para(f"This is to certify that the thesis entitled above, submitted by {AUTHOR}, was carried out under my supervision and that the simulation-based nature of the seasonal results is stated clearly in the text.")
para("\n\n[Signature]\n[Name of Supervisor]\n[Designation], Department of Farm Power and Machinery, Bangladesh Agricultural University\n\n[Signature]\n[Name of Co-supervisor]\n[Designation]", align=WD_ALIGN_PARAGRAPH.LEFT)

h1("ACKNOWLEDGEMENTS")
para("[To be written by the author: supervisors, BINA Irrigation and Water Management Division staff who supported the 2021 lysimeter tests, department, family and funders.]", italic=True)

h1("ABSTRACT")
para(
    f"Manual Alternate Wetting and Drying (AWD) saves irrigation water in Boro rice but is rarely adopted because farmers must inspect field-water tubes by hand {cite('lampayan2015')}. "
    f"This study developed a four-sensor ultrasonic AWD controller and evaluated it in two parts. First, a 2021 ESP32 prototype with four ultrasonic sensors was tested in a lysimeter at BINA, Mymensingh; "
    f"against a meter scale it achieved a mean accuracy of {cal_acc.mean():.1f}% (RMSE {cal_rmse:.2f} cm, n = 14). "
    f"Second, the proposed field-scale controller was evaluated in a daily water-balance simulator driven by ERA5 reanalysis weather for Mymensingh, modelling BRRI dhan29 stage thresholds, sensor noise, outlier rejection, the control state machine and a continuously flooded comparison plot on the same soil model. "
    f"For the default season ({start_date} to {end_date}), the simulated controller applied {f1(m['totalAwdWaterMm'])} mm in {m['totalAwdEvents']} pumping events against {f1(m['totalConvWaterMm'])} mm in {m['totalConvEvents']} events under continuous flooding, a saving of {m['waterSavedPct']:.1f}%, with {m['energySavedPct']:.1f}% less pump energy. "
    f"Across six planting dates the saving ranged from {pct_range(dad_on_base)} with the Days-After-Disappearance backup trigger enabled and {pct_range(dad_off_base)} with the tube threshold alone, below the 15–30% often reported from field trials {cite('bouman2007')}. "
    f"Yield was not simulated. A full-season field trial is required before the savings can be claimed for real fields."
)
para("**Keywords:** alternate wetting and drying; automated irrigation; ultrasonic sensing; ESP32; water-balance simulation; BRRI dhan29; Bangladesh", align=WD_ALIGN_PARAGRAPH.LEFT)

doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
toc("TABLE OF CONTENTS", 'TOC \\o "1-2" \\h \\z \\u')
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
toc("LIST OF TABLES", 'TOC \\h \\z \\t "Table Caption,1"')
doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
toc("LIST OF FIGURES", 'TOC \\h \\z \\t "Figure Caption,1"')

h1("LIST OF ABBREVIATIONS")
abbr = [("AWD", "Alternate Wetting and Drying"), ("BAU", "Bangladesh Agricultural University"), ("BINA", "Bangladesh Institute of Nuclear Agriculture"),
        ("BRRI", "Bangladesh Rice Research Institute"), ("CF", "Continuous Flooding"), ("DAD", "Days After Disappearance (of ponded water)"),
        ("DAT", "Days After Transplanting"), ("ERA5", "ECMWF fifth-generation atmospheric reanalysis"), ("ETc / ET0", "Crop / reference evapotranspiration"),
        ("FSM", "Finite-State Machine"), ("Kc", "Crop coefficient"), ("RMSE", "Root Mean Square Error"), ("WP", "Water Productivity")]
table(["Abbreviation", "Meaning"], abbr, "Abbreviations used in this thesis", col_widths=[1.4, 4.3], font_pt=10)

# ===========================================================================
# MAIN MATTER (arabic page numbers)
# ===========================================================================
main = doc.add_section(WD_SECTION.NEW_PAGE)
footer_page_number(main)
set_page_numbering(main, "decimal", 1)

start_chapter(1, "Introduction")
h2("1.1 Background")
para(f"Boro rice, grown in the dry season from January to June, is the largest rice crop in Bangladesh and depends almost entirely on groundwater irrigation {cite('kabir2015')}. "
     f"Continuous flooding keeps 3–7 cm of standing water for most of the season, and a large share of the water applied leaves the field as seepage and percolation rather than as crop transpiration {cite('bouman2001', 'tuong2005')}. "
     "In districts with heavy tube-well use, falling groundwater levels raise pumping costs and threaten the sustainability of Boro production.", indent_first=True)
h2("1.2 Alternate Wetting and Drying")
para(f"Under Safe AWD, ponded water is allowed to recede until the water level inside a perforated field-water tube falls to about 15 cm below the soil surface, and the field is then re-flooded to 3–5 cm {cite('bouman2007')}. "
     f"A meta-analysis of field experiments found that mild AWD reduced water use substantially with little or no yield loss {cite('carrijo2017')}, and AWD also lowers methane emissions {cite('linquist2015')}.", indent_first=True)
h2("1.3 Barriers to adoption")
para(f"Adoption of AWD among smallholders remains limited {cite('lampayan2015')}. Farmers must walk to each plot, read the tube by eye, and start the pump at the right moment, and many fear yield loss if irrigation is delayed. "
     f"Automating the measurement and the pump decision removes these steps; automatic paddy irrigation systems have been demonstrated in other regions {cite('masseroni2018')}.", indent_first=True)
h2("1.4 Objectives")
bullets([
    "To design a low-cost controller that measures field-water tube levels with four ultrasonic sensors and switches the pump automatically.",
    f"To calibrate the ultrasonic sensing against a meter scale in a lysimeter (2021 prototype {cite('khan2021')}).",
    "To develop a stage-wise AWD rule set for BRRI dhan29 with outlier rejection and safety interlocks.",
    "To estimate, by simulation over real weather, the irrigation water, pumping events and energy of the automated controller compared with continuous flooding, and how sensitive these are to planting date, trigger rule and soil percolation.",
], numbered=True)
h2("1.5 Scope and what was measured")
para("Only the sensor calibration (Section 4.1) was measured. The field-scale four-tube controller has not yet been deployed for a season; its seasonal performance (Sections 4.2–4.7 and Chapter 5) is simulated. Grain yield, methane flux and labour were not measured or simulated, and statements about them rely on the literature.", indent_first=True)

start_chapter(2, "Theory and Model Equations")
h2("2.1 Field water balance")
para("The simulator advances a daily water balance for each quadrant of a bunded plot:")
equation("eq_2_1")
para("where W is the water level (cm, negative below the soil surface), I irrigation, P_eff effective rainfall after canopy interception, ETc crop evapotranspiration, S_p seepage and percolation, and O overflow above the 7.5 cm bund crest. Below the surface, a change in stored water is converted to a change in perched water-table depth with a drainable porosity of 0.16.")
h2("2.2 Crop evapotranspiration")
para(f"Reference evapotranspiration ET0 follows FAO-56 Penman–Monteith {cite('allen1998')}:")
equation("eq_2_2")
para("Crop evapotranspiration uses the single crop coefficient:")
equation("eq_2_3")
para("Kc is interpolated within each configured growth stage: 1.05 during establishment, rising to 1.17 by the end of tillering and 1.25 at flowering, falling to 1.00 by the end of grain filling and 0.65 at harvest. These values are assumptions within the FAO-56 range for rice, not local measurements.")
h2("2.3 Ultrasonic ranging")
para("An ultrasonic sensor measures the echo time of a 40 kHz pulse. The distance and the temperature-dependent speed of sound are:")
equation("eq_2_4")
equation("eq_2_5")
para("With the transducer mounted at height H_mount above the soil surface over a perforated tube, the water level in the tube is:")
equation("eq_2_6")
h2("2.4 Seepage and percolation")
para("Seepage and percolation increase with ponding depth and surge briefly after re-flooding cracked soil:")
equation("eq_2_7")
para(f"S_base is the ponded baseline ({base_perc:.1f} mm/day by default), c_h = 0.18 mm/day per cm of ponding, and S_crack = 2.8 and 1.2 mm/day on the day of and the day after re-flooding. When the surface is dry, losses fall to 0.75–0.5 times S_base. "
     "The same function is used for the continuously flooded plot, so the two treatments differ only in water management. S_base was not measured; Section 4.7 tests its influence.")
h2("2.5 Outlier rejection")
para(f"Each sensor takes a burst of readings and reports the median. The station then combines the four tubes. With four valid tubes, the default median filter discards the highest and lowest readings only when they deviate from the mean of the middle two by more than 3.5 cm:")
equation("eq_2_8")
equation("eq_2_9")
para(f"Mean ± 2σ, interquartile-range fences and the modified z-score {cite('iglewicz1993')} based on the median absolute deviation {cite('rousseeuw1993')} are also available.")
h2("2.6 Water productivity and pumping energy")
para("Irrigation water productivity, pump power and energy are:")
equation("eq_2_10")
equation("eq_2_11")
equation("eq_2_12")
para(f"Y is grain yield. Because yield was not simulated, the same assumed yield ({m['grainYieldKgHa']:,} kg/ha) is used for both treatments, so differences in WP reflect water use only.")

start_chapter(3, "Materials and Methods")
h2("3.1 Study design")
para("The study has two parts: (1) a laboratory-scale prototype with a lysimeter calibration, carried out in 2021, and (2) a simulation study of the proposed field-scale controller over real weather. Table 3.1 summarises which results come from which part.", indent_first=True)
table(["Component", "Source", "Status"], [
    ("Ultrasonic sensor accuracy", "2021 prototype, BINA lysimeter", "Measured (n = 14)"),
    ("Pump on/off control logic", "2021 prototype (single threshold) and simulator (stage-wise FSM)", "Prototype tested; stage-wise logic simulated"),
    ("Seasonal water use, events, energy", "Simulator with ERA5 weather", "Simulated"),
    ("Grain yield", "Literature assumption", "Not measured or simulated"),
    ("Methane, labour, payback", "Literature and stated assumptions", "Scenario estimates"),
], "Sources of the results reported in this thesis", col_widths=[1.9, 2.4, 1.5])

h2("3.2 2021 prototype and calibration")
para(f"The prototype {cite('khan2021', 'khan2025')} used an ESP32 microcontroller, four downward-facing ultrasonic sensors on a wooden frame, a relay and a small DC pump. It was first tested in a model box and then installed in a lysimeter at BINA, Mymensingh. "
     "The water level was measured with a meter scale and compared with the sensor reading on 14 occasions between 2.9 and 4.1 cm depth. Accuracy was computed as:", indent_first=True)
equation("eq_3_1")
para("The prototype firmware (main and sub-station) is kept in the project repository under firmware/2021-prototype.")

h2("3.3 Proposed field-scale controller")
para("The proposed controller places one ultrasonic sensor over a perforated 100 mm PVC field-water tube in each of the four quadrants of the plot (S1–S4). Sub-stations send readings to an ESP32 central station by ESP-NOW; the central station drives the pump contactor through an isolated relay. "
     "This design has not yet been built at field scale. Component choices and power figures in this section are design values.", indent_first=True)
for path, cap in (("../public/figures/fig_substation_schematic.png", "Design of a sensor sub-station over a perforated field-water tube (proposed, not yet built at field scale)"),
                  ("../public/figures/fig_gateway_schematic.png", "Design of the central station and pump contactor interface (proposed)")):
    if os.path.exists(os.path.join(DIR, path)):
        figure(path, cap, width_in=5.6)

h2("3.4 Simulation model")
para(f"The simulator (TypeScript, in the project repository) runs one day at a time from transplanting to harvest. Its inputs and assumptions are:", indent_first=True)
bullets([
    f"**Weather:** daily ERA5 reanalysis {cite('hersbach2020')} for Mymensingh (24.76° N, 90.41° E), 2023-01-01 to 2024-06-30, including FAO-56 ET0, rainfall, temperature and radiation.",
    f"**Plot:** {plot_area} m², four quadrants with micro-relief of +0.55, +0.10, −0.60 and −0.15 cm and seepage multipliers of 1.05, 0.92, 0.96 and 1.07 (assumed).",
    f"**Soil:** drainable porosity 0.16 and the seepage model of Section 2.4 with S_base = {base_perc:.1f} mm/day (assumed).",
    f"**Sensors:** {cfg['sensorNetwork']['sensorModel']} noise model with 0.1 cm quantisation, temperature compensation, rare condensation glitches, and packet delivery of {cfg['sensorNetwork']['targetPdr']}%; {cfg['outlier']['samplesPerCycle']} pulses per reading.",
    f"**Pump:** {cfg['pump']['hp']} HP, motor efficiency {cfg['pump']['motorEfficiency']}%, nominal discharge {cfg['pump']['flowRate']} m³/h varying ±4% with grid voltage, tariff {cfg['pump']['electricityCost']} BDT/kWh.",
    "**Conventional plot:** kept between 2 and 6 cm of standing water until terminal drainage, using the same weather, seepage function and pump.",
    "**Both plots** start with 40 mm for puddling and transplanting.",
    "**Random noise** uses a fixed seed (20240115), so every run is reproducible.",
])

h2("3.5 Stage-wise control rules")
rows = []
for t in cfg["thresholds"]:
    trig = "None (drain)" if t["triggerCm"] is None else f"{t['triggerCm']:+.1f} cm"
    rows.append((t["stageName"], f"{t['datStart']}–{t['datEnd']}", trig, f"+{t['targetMaxCm']:.1f} cm" if t["targetMaxCm"] else "—", t["targetDisplay"]))
table(["Stage", "DAT", "Trigger level", "Refill to", "Regime"], rows, "Stage-wise trigger and refill levels for BRRI dhan29 used by the controller", col_widths=[1.4, 0.7, 1.0, 0.9, 1.8])
para(f"The central station runs a finite-state machine (idle, pre-checks, actuation, settlement, fault, inactive). It starts the pump when any valid tube reaches the stage trigger level, or, if enabled, when the surface has been dry for 3 days during tillering or 2 days during grain filling (DAD backup rule), "
     f"provided at least {cfg['safety']['antiCyclingMin']} minutes have passed since the last irrigation. The pump never runs in the fault state (no valid sensor) or during terminal drainage.", indent_first=True)
h2("3.6 Safety interlocks")
bullets([
    f"Anti-cycling lockout of {cfg['safety']['antiCyclingMin']} minutes after each irrigation.",
    f"Maximum pump runtime of {watchdog} minutes per event; the model stops the pump at this limit and records the partial refill.",
    "Fault lockout when no sensor reading is valid; the station holds the last valid level for display and does not irrigate.",
    "Bund overflow at +7.5 cm.",
])
h2("3.7 Scenarios and sensitivity analysis")
para(f"The default run uses transplanting on {cfg['field']['transplantingDate']} with the DAD rule enabled. To show how robust the result is, the model was also run for {len(planting_dates)} planting dates ({', '.join(planting_dates)}), with the DAD rule on and off, and with S_base of {', '.join(f'{p:.1f}' for p in percs)} mm/day ({len(sens)} runs).", indent_first=True)
h2("3.8 Software verification")
para("Automated tests check that runs are deterministic, that the water recorded per day matches the pumping events, that the pump never runs without a valid sensor or beyond the runtime limit, that each outlier method rejects an injected spike, and that crop coefficients follow the configured stages. The tests run on every change through continuous integration.", indent_first=True)

start_chapter(4, "Results and Discussion")
h2("4.1 Sensor calibration (measured)")
para(f"Table 4.1 lists the 14 calibration readings. Accuracy ranged from {cal_acc.min():.1f}% to {cal_acc.max():.1f}% with a mean of {cal_acc.mean():.1f}%. "
     f"The mean absolute error was {np.mean(np.abs(cs - cm_)):.2f} cm, RMSE {cal_rmse:.2f} cm and mean bias {cal_bias:+.2f} cm. "
     f"The regression of sensor on meter-scale reading was y = {cal_fit[0]:.3f}x + {cal_fit[1]:.3f} with R² = {cal_r2:.2f}. The modest R² reflects the narrow 1.2 cm range tested; a calibration over the full −20 to +10 cm operating range is needed.", indent_first=True)
table(["Obs.", "Meter scale (cm)", "Sensor (cm)", "Abs. error (cm)", "Accuracy (%)"],
      [(i + 1, f"{cm_[i]:.2f}", f"{cs[i]:.2f}", f"{abs(cs[i] - cm_[i]):.2f}", f"{cal_acc[i]:.1f}") for i in range(14)],
      "Ultrasonic sensor calibration in the BINA lysimeter (2021 prototype, measured)", col_widths=[0.6, 1.3, 1.1, 1.3, 1.1])
figure("fig4_sensor_calibration.png", "Calibration of the 2021 prototype: (a) sensor against meter scale; (b) distribution of errors (measured, n = 14)")

h2("4.2 Simulated seasonal water levels")
para(f"Figure 4.2 shows the simulated default season from {start_date} to {end_date} (DAT 0–{season_days}). Rainfall in the ERA5 record totalled {f1(rain_total)} mm, most of it after mid-April. "
     f"The controller kept standing water during establishment and flowering, let the tubes dry towards the trigger level during tillering, panicle initiation and grain filling, and stopped irrigating at the start of terminal drainage.", indent_first=True)
figure("fig1_seasonal_hydrology.png", f"Simulated water levels in the four quadrant tubes, consolidated level and pumping events for the default season ({start_date} to {end_date}); rainfall from ERA5")
h2("4.3 Simulated differences between quadrants")
para(f"Because of the assumed micro-relief, the high quadrant S1 dried first and the low quadrant S3 last (Figure 4.3). The conservative rule starts irrigation as soon as any tube reaches the trigger, so the driest quadrant governs timing. "
     f"Over the season {m['totalOutliersRejected']} of {m['totalSensorReadings']} simulated readings ({m['outlierRejectionRatePct']:.1f}%) were rejected, mostly as dropped packets. The S1–S2 R² of {m['sensorAgreementR2']:.2f} is a property of the noise model, not evidence of field agreement.", indent_first=True)
figure("fig5_quadrant_heterogeneity.png", "Simulated water levels in the four quadrant tubes during active tillering (modelled micro-relief)")

h2("4.4 Simulated pumping events")
para(f"The controller irrigated {m['totalAwdEvents']} times (Table 4.2). Runtimes ranged from {min(runtimes):.1f} to {max(runtimes):.1f} minutes; {capped_events} event(s) reached the {watchdog}-minute watchdog and were stopped before the target depth. "
     f"Total runtime was {m['totalAwdRuntimeHours']:.1f} h against {m['totalConvRuntimeHours']:.1f} h under continuous flooding.", indent_first=True)
ev_rows = []
for e in events:
    rec = next(r for r in records if r["dat"] == e["dat"])
    ev_rows.append((rec["dateStr"], e["dat"], e["stageName"], f"{e['initialDepthCm']:+.1f}", f"{e['waterAddedMm']:.1f}", f"{e['volumeM3']:.1f}", f"{e['runtimeMinutes']:.1f}", f"{e['energyKwh']:.2f}"))
table(["Date", "DAT", "Stage", "Level before (cm)", "Water (mm)", "Volume (m³)", "Runtime (min)", "Energy (kWh)"], ev_rows,
      f"Simulated AWD pumping events, default season ({plot_area} m² plot)", font_pt=8)
figure("fig3_pumping_chronology.png", "Simulated AWD pumping events: volume delivered and pump runtime against the watchdog limit")

h2("4.5 Simulated water use by growth stage")
conv_by_stage = {}
for t in cfg["thresholds"]:
    conv_by_stage[t["id"]] = sum(e["waterAddedMm"] for e in conv_events if t["datStart"] <= e["dat"] <= t["datEnd"]) + (40.0 if t["datStart"] == 0 else 0.0)
st_rows = []
for s in m["stageWaterFulfillments"]:
    conv = conv_by_stage[s["stageId"]]
    diff = f"{(conv - s['irrigationAwdMm']) / conv * 100:+.0f}%" if conv > 0 else "—"
    st_rows.append((s["stageName"], f"{s['datStart']}–{s['datEnd']}", f"{s['irrigationAwdMm']:.1f}", f"{conv:.1f}", diff, f"{s['rainfallMm']:.1f}"))
table(["Stage", "DAT", "AWD irrigation (mm)", "CF irrigation (mm)", "Saved", "Rainfall (mm)"], st_rows,
      "Simulated irrigation by growth stage, AWD controller vs continuous flooding (CF), including 40 mm puddling water in establishment")
para("Savings came mainly from tillering and grain filling, the two stages where drying is allowed. During flowering the controller keeps the field ponded, and its higher refill target can make it use more water than the conventional plot in that stage.", indent_first=True)
figure("fig2_stage_water_balance.png", "Simulated irrigation by growth stage for the AWD controller and continuous flooding, with ERA5 rainfall")

h2("4.6 Simulated season totals")
table(["Metric", "AWD controller", "Continuous flooding", "Difference"], [
    ("Irrigation applied (mm)", f1(m["totalAwdWaterMm"]), f1(m["totalConvWaterMm"]), f"{-m['waterSavedMm']:+.1f} ({-m['waterSavedPct']:+.1f}%)"),
    ("Pumping events", m["totalAwdEvents"], m["totalConvEvents"], f"{m['totalAwdEvents'] - m['totalConvEvents']:+d}"),
    ("Pump runtime (h)", f1(m["totalAwdRuntimeHours"]), f1(m["totalConvRuntimeHours"]), f"{-m['runtimeSavedHours']:+.1f}"),
    ("Pump energy (kWh per plot)", f1(m["pumpEnergyAwdKwh"]), f1(m["pumpEnergyConvKwh"]), f"{-m['energySavedKwh']:+.1f} ({-m['energySavedPct']:+.1f}%)"),
    ("Electricity cost (BDT per ha)", f"{round(m['costAwdBdt'] * ha_factor):,}", f"{round(m['costConvBdt'] * ha_factor):,}", f"{-cost_saved_ha:+,}"),
    ("Irrigation WP at assumed yield (kg/m³)", f"{m['waterProductivityAwd']:.3f}", f"{m['waterProductivityConv']:.3f}", f"{m['waterProductivityAwd'] - m['waterProductivityConv']:+.3f}"),
], "Simulated season totals for the default run")
para(f"In the default run the controller saved {f1(m['waterSavedMm'])} mm ({m['waterSavedPct']:.1f}%) of irrigation water and {m['energySavedPct']:.1f}% of pump energy. Irrigation water productivity rose from {m['waterProductivityConv']:.3f} to {m['waterProductivityAwd']:.3f} kg/m³, but only because less water was used at the same assumed yield.", indent_first=True)

h2("4.7 Sensitivity to planting date, trigger rule and percolation")
sens_rows = []
for dad in (True, False):
    for p in percs:
        v = sens_values(dad, p)
        sens_rows.append(("On" if dad else "Off", f"{p:.1f}", f"{np.median(v):.1f}", f"{min(v):.1f} to {max(v):.1f}"))
table(["DAD rule", "S_base (mm/day)", "Median saving (%)", "Range over planting dates (%)"], sens_rows,
      f"Simulated irrigation saving across {len(planting_dates)} planting dates in 2023 and 2024")
figure("fig6_sensitivity.png", "Simulated irrigation saving for each planting date (dots) and median (bar), by trigger rule and percolation baseline")
para(f"With the DAD rule on, savings ranged from {pct_range(dad_on_all)} across all runs; with the tube threshold alone they ranged from {pct_range(dad_off_all)}. "
     "The DAD rule often re-floods the field before the tubes reach −15 cm, which shortens drying periods and reduces savings. Planting date matters because rainfall timing varies between years.", indent_first=True)

h2("4.8 Discussion")
para(f"Field studies typically report irrigation savings of 15–30% for Safe AWD {cite('bouman2007', 'carrijo2017')}, more than this simulation shows. Three factors explain the gap. "
     "First, the model's ponded percolation is low (1.6 mm/day by default), and most AWD savings come from reducing percolation and seepage during dry spells. "
     "Second, the controller is deliberately cautious: it irrigates when any one tube reaches the trigger, and the DAD rule adds earlier irrigations. "
     "Third, the refill target (+5 cm) is higher than the conventional plot's mean depth, so each AWD refill must replace both the drained pore water and a deeper pond. "
     "An earlier version of the model gave a 21% saving, but it used a higher, different seepage formula for the conventional plot only; with a shared soil model that advantage disappears. "
     "These results suggest that for the controller to save water at the scale reported in the field, the trigger should rely on the tube threshold, the refill target should be lowered to 3 cm, and the soil percolation at the target site should be measured.", indent_first=True)

start_chapter(5, "Economic and Environmental Scenario Estimates")
para("The estimates in this chapter combine simulated water and energy with stated assumptions. They indicate orders of magnitude and are not measured outcomes.", indent_first=True)
h2("5.1 Energy and cost")
para(f"The simulated electricity saving was {energy_saved_ha:.0f} kWh/ha per season, or about {cost_saved_ha:,} BDT/ha at {cfg['pump']['electricityCost']} BDT/kWh. Grid emissions avoided at an assumed 0.67 kg CO₂/kWh are about {m['co2AvoidedKgHa']} kg CO₂ per hectare. "
     "At these values the controller does not pay for itself through electricity alone; any economic case depends on labour saved and on reducing the risk of missed irrigations, which were not quantified.", indent_first=True)
h2("5.2 Methane")
para(f"Methane was not modelled. Field studies indicate that AWD can substantially reduce methane emissions {cite('linquist2015')}, and the IPCC applies lower emission scaling factors to intermittently flooded rice {cite('ipcc2019')}. Whether the drying produced by this controller is enough to obtain such reductions should be measured in a field trial.", indent_first=True)
h2("5.3 National scenario")
para(f"Scaling the simulated saving of {m['groundwaterSavedM3Ha']} m³/ha to 4.8 million ha of Boro rice would give about {m['nationalSavingsBillionM3']:.2f} billion m³ per season. This figure assumes every field behaves like the simulated plot and should be read only as an illustration of scale.", indent_first=True)

start_chapter(6, "Conclusions and Recommendations")
h2("6.1 Conclusions")
bullets([
    f"The 2021 prototype measured shallow ponding with a mean accuracy of {cal_acc.mean():.1f}% (RMSE {cal_rmse:.2f} cm) over a 2.9–4.1 cm range.",
    f"In simulation, the proposed four-tube controller saved {pct_range(dad_on_all)} of irrigation water with the DAD backup rule and {pct_range(dad_off_all)} with the tube threshold alone, with similar relative energy savings.",
    "The controller never irrigated without a valid sensor, never ran beyond the runtime limit and stopped irrigation for terminal drainage, as the safety rules require.",
    "The simulated savings are smaller than typical field reports; the trigger rule, refill depth and soil percolation are the main levers.",
], numbered=True)
h2("6.2 Limitations")
bullets([
    "Seasonal results are simulated; the field-scale controller has not yet been tested for a season.",
    "Soil percolation, quadrant micro-relief, sensor noise and crop coefficients are assumed rather than measured at the site.",
    "Yield, methane and labour were not measured or modelled.",
    "The calibration covered only 2.9–4.1 cm of ponding, not the −20 to +10 cm range the tubes must measure.",
    "The model uses a daily time step, so within-day pump control and the 30-minute settlement period are simplified.",
])
h2("6.3 Recommendations and future work")
bullets([
    "Run a full Boro-season field trial with the four-tube controller beside a continuously flooded control plot, measuring irrigation volume, energy, yield and, if possible, methane.",
    "Calibrate the sensors across the full −20 to +10 cm range inside field-water tubes.",
    "Measure percolation and seepage at the trial site and use them in the model.",
    "Compare trigger rules (tube threshold only vs. with DAD) and a 3 cm refill target in the field.",
    "Add long-range telemetry (LoRa) and a manual override for farmers.",
], numbered=True)

# References
h1("REFERENCES")
for k in sorted(cited, key=lambda key: REFS[key][1]):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Inches(0.5)
    p.paragraph_format.first_line_indent = Inches(-0.5)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.space_after = Pt(6)
    p.add_run(REFS[k][1])

# Appendix A: full daily data
h1("APPENDIX A: SIMULATED DAILY DATA FOR THE DEFAULT SEASON")
chapter.update(n="A", fig=0, tab=0)
para(f"All {len(records)} days of the default simulation (DAT 0–{season_days}). Weather from ERA5; water levels and pump status are simulated. The same data are in thesis/simulation_data.json.", size=10)
rows = [(r["dat"], r["dateStr"][5:], r["stageName"][:12], f"{r['tempC']:.1f}", f"{r['rainfallMm']:.1f}", f"{r['etMm']:.1f}", f"{r['etcMm']:.1f}",
         f"{r['standingWaterLevelCm']:.1f}", f"{r['perchedWaterLevelCm']:.1f}", f"{r['waterAddedAwdMm']:.1f}" if r["isPumpingAwd"] else "") for r in records]
table(["DAT", "Date", "Stage", "T (°C)", "Rain (mm)", "ET0 (mm)", "ETc (mm)", "Ponded (cm)", "Tube level (cm)", "Irrigation (mm)"], rows,
      "Simulated daily water balance, default season", font_pt=7.5)

# Appendix B: controller logic
h1("APPENDIX B: CONTROLLER LOGIC")
chapter.update(n="B", fig=0, tab=0)
para("The full source is in the project repository: the simulated controller in src/engine/fsm.ts and src/engine/simulationEngine.ts, and the 2021 prototype firmware in firmware/2021-prototype. The core irrigation decision, as modelled, is:", size=11)
code = (
    "every reading cycle:\n"
    "  valid = sensors passing range, packet and outlier checks\n"
    "  if valid is empty:                      state = FAULT (pump off)\n"
    "  elif stage is Ripening:                 state = INACTIVE (pump off)\n"
    "  elif minutes_since_last_irrigation < 120: wait (anti-cycling)\n"
    "  elif any(valid tube level <= stage trigger) or DAD rule met:\n"
    "      run pump until consolidated level >= stage refill target\n"
    "      or runtime reaches 60 min (watchdog)\n"
    "      then settle 30 min and return to IDLE\n"
)
p = doc.add_paragraph()
p.paragraph_format.line_spacing = 1.0
r = p.add_run(code)
r.font.name = "Consolas"
r.font.size = Pt(9)

os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
doc.save(OUTPUT)
print(f"Wrote {OUTPUT} ({os.path.getsize(OUTPUT) / 1024:.0f} KB); {len(cited)} references cited")
