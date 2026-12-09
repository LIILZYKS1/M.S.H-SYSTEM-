export type LabAnalyteDef = {
  parameter: string;
  unit: string;
  refRange: string;
  low?: number;
  high?: number;
  critLow?: number;
  critHigh?: number;
  qualAbnormal?: string[];
};

export type GlobalLabTest = {
  code: string;
  name: string;
  category:
    | 'Hematology & Coagulation'
    | 'Blood Bank'
    | 'Clinical Chemistry'
    | 'Cardiac & Critical Care'
    | 'Endocrinology & Hormones'
    | 'Microbiology & C&S'
    | 'Parasitology, Urine & Stool'
    | 'Serology & Immunology'
    | 'Tumor Markers & Molecular';
  specimen: string;
  priceKes: number;
  analytes: LabAnalyteDef[];
};

export const GLOBAL_LAB_CATALOG: GlobalLabTest[] = [
  // HEMATOLOGY & COAGULATION
  { code: 'HEM-01', name: 'Complete Blood Count (CBC + 5-Part Diff)', category: 'Hematology & Coagulation', specimen: 'EDTA Whole Blood', priceKes: 800, analytes: [
    { parameter: 'Hemoglobin (Hb)', unit: 'g/dL', refRange: '12.0 - 17.5', low: 12.0, high: 17.5, critLow: 7.0, critHigh: 20.0 },
    { parameter: 'WBC Count', unit: 'x10^9/L', refRange: '4.0 - 11.0', low: 4.0, high: 11.0, critLow: 2.0, critHigh: 30.0 },
    { parameter: 'Platelets (PLT)', unit: 'x10^9/L', refRange: '150 - 450', low: 150, high: 450, critLow: 50, critHigh: 1000 },
    { parameter: 'RBC Count', unit: 'x10^12/L', refRange: '4.2 - 5.9', low: 4.2, high: 5.9 },
    { parameter: 'PCV / Hematocrit', unit: '%', refRange: '36.0 - 52.0', low: 36.0, high: 52.0 },
    { parameter: 'MCV', unit: 'fL', refRange: '80 - 100', low: 80, high: 100 },
    { parameter: 'MCH / MCHC', unit: 'pg / g/dL', refRange: '27-33 / 32-36' },
    { parameter: 'Neutrophils', unit: '%', refRange: '40 - 75', low: 40, high: 75 },
    { parameter: 'Lymphocytes', unit: '%', refRange: '20 - 45', low: 20, high: 45 },
    { parameter: 'Monocytes / Eosinophils', unit: '%', refRange: '2-10 / 1-6' },
  ]},
  { code: 'HEM-02', name: 'Erythrocyte Sedimentation Rate (ESR)', category: 'Hematology & Coagulation', specimen: 'EDTA / Citrate Blood', priceKes: 350, analytes: [
    { parameter: 'ESR (1st Hour)', unit: 'mm/hr', refRange: '0 - 20', low: 0, high: 20 },
  ]},
  { code: 'HEM-03', name: 'Peripheral Blood Film (PBF) Morphology', category: 'Hematology & Coagulation', specimen: 'EDTA Whole Blood', priceKes: 700, analytes: [
    { parameter: 'RBC Morphology', unit: 'Microscopy', refRange: 'Normocytic Normochromic', qualAbnormal: ['microcytic', 'macrocytic', 'hypochromic', 'sickle', 'blast', 'schistocytes'] },
    { parameter: 'WBC & Platelet Film', unit: 'Microscopy', refRange: 'Normal Distribution', qualAbnormal: ['blasts', 'atypical', 'thrombocytopenia', 'leukocytosis'] },
  ]},
  { code: 'HEM-04', name: 'Reticulocyte Count', category: 'Hematology & Coagulation', specimen: 'EDTA Whole Blood', priceKes: 600, analytes: [
    { parameter: 'Reticulocytes', unit: '%', refRange: '0.5 - 2.5', low: 0.5, high: 2.5 },
  ]},
  { code: 'HEM-05', name: 'Sickling Test & Hb Electrophoresis', category: 'Hematology & Coagulation', specimen: 'EDTA Whole Blood', priceKes: 1800, analytes: [
    { parameter: 'Sickling Solubility Screen', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive'] },
    { parameter: 'Hb Pattern (AA / AS / SS)', unit: 'Electrophoresis', refRange: 'Hb AA', qualAbnormal: ['ss', 'sc', 's-beta'] },
  ]},
  { code: 'HEM-06', name: 'Coagulation Profile (PT / INR / aPTT)', category: 'Hematology & Coagulation', specimen: 'Sodium Citrate (Blue Top)', priceKes: 1500, analytes: [
    { parameter: 'Prothrombin Time (PT)', unit: 'sec', refRange: '11.0 - 13.5', low: 11.0, high: 13.5, critHigh: 30 },
    { parameter: 'INR', unit: 'Ratio', refRange: '0.8 - 1.2', low: 0.8, high: 1.2, critHigh: 4.5 },
    { parameter: 'aPTT', unit: 'sec', refRange: '25 - 35', low: 25, high: 35, critHigh: 70 },
  ]},
  { code: 'HEM-07', name: 'D-Dimer Quantitative', category: 'Hematology & Coagulation', specimen: 'Sodium Citrate (Blue Top)', priceKes: 2500, analytes: [
    { parameter: 'D-Dimer', unit: 'ng/mL FEU', refRange: '< 500', low: 0, high: 500, critHigh: 2000 },
  ]},
  { code: 'HEM-08', name: 'Bleeding Time & Clotting Time (BT/CT)', category: 'Hematology & Coagulation', specimen: 'Capillary / Whole Blood', priceKes: 400, analytes: [
    { parameter: 'Bleeding Time (Duke/Ivy)', unit: 'min', refRange: '2 - 7', low: 2, high: 7 },
    { parameter: 'Clotting Time', unit: 'min', refRange: '4 - 10', low: 4, high: 10 },
  ]},
  // BLOOD BANK
  { code: 'BBK-01', name: 'Blood Grouping & Rhesus (ABO / RhD)', category: 'Blood Bank', specimen: 'EDTA Whole Blood', priceKes: 400, analytes: [
    { parameter: 'ABO Blood Group', unit: 'Group', refRange: 'A / B / AB / O' },
    { parameter: 'Rhesus (D) Factor', unit: 'Factor', refRange: 'Positive / Negative' },
  ]},
  { code: 'BBK-02', name: 'Blood Crossmatch & Compatibility', category: 'Blood Bank', specimen: 'EDTA + Plain Serum', priceKes: 1000, analytes: [
    { parameter: 'Recipient ABO/Rh', unit: 'Group', refRange: 'Confirmed' },
    { parameter: 'Donor Unit Pack No.', unit: 'ID', refRange: 'Recorded' },
    { parameter: 'Major & Minor Crossmatch', unit: 'Compatibility', refRange: 'Compatible', qualAbnormal: ['incompatible', 'agglutination'] },
  ]},
  { code: 'BBK-03', name: 'Coombs Test (Direct DAT & Indirect IAT)', category: 'Blood Bank', specimen: 'EDTA / Plain Serum', priceKes: 1200, analytes: [
    { parameter: 'Direct Coombs (DAT)', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive'] },
    { parameter: 'Indirect Coombs (IAT)', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive'] },
  ]},
  // CLINICAL CHEMISTRY
  { code: 'CHM-01', name: 'Liver Function Tests (LFTs Full Panel)', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 1800, analytes: [
    { parameter: 'ALT (SGPT)', unit: 'U/L', refRange: '7 - 56', low: 7, high: 56, critHigh: 500 },
    { parameter: 'AST (SGOT)', unit: 'U/L', refRange: '10 - 40', low: 10, high: 40, critHigh: 500 },
    { parameter: 'ALP', unit: 'U/L', refRange: '44 - 147', low: 44, high: 147 },
    { parameter: 'GGT', unit: 'U/L', refRange: '8 - 61', low: 8, high: 61 },
    { parameter: 'Total Bilirubin', unit: 'umol/L', refRange: '3.4 - 20.5', low: 3.4, high: 20.5, critHigh: 250 },
    { parameter: 'Direct Bilirubin', unit: 'umol/L', refRange: '0.0 - 5.1', low: 0, high: 5.1 },
    { parameter: 'Total Protein', unit: 'g/L', refRange: '60 - 83', low: 60, high: 83 },
    { parameter: 'Serum Albumin', unit: 'g/L', refRange: '35 - 50', low: 35, high: 50 },
  ]},
  { code: 'CHM-02', name: 'Renal Function & Electrolytes (UECs)', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 1600, analytes: [
    { parameter: 'Serum Urea', unit: 'mmol/L', refRange: '2.5 - 7.1', low: 2.5, high: 7.1, critHigh: 35 },
    { parameter: 'Serum Creatinine', unit: 'umol/L', refRange: '53 - 115', low: 53, high: 115, critHigh: 500 },
    { parameter: 'Sodium (Na+)', unit: 'mmol/L', refRange: '135 - 145', low: 135, high: 145, critLow: 120, critHigh: 160 },
    { parameter: 'Potassium (K+)', unit: 'mmol/L', refRange: '3.5 - 5.1', low: 3.5, high: 5.1, critLow: 2.8, critHigh: 6.2 },
    { parameter: 'Chloride (Cl-)', unit: 'mmol/L', refRange: '98 - 107', low: 98, high: 107 },
  ]},
  { code: 'CHM-03', name: 'Lipid Profile (TC, TG, HDL, LDL)', category: 'Clinical Chemistry', specimen: 'Fasting Plain Serum', priceKes: 1800, analytes: [
    { parameter: 'Total Cholesterol', unit: 'mmol/L', refRange: '< 5.2', low: 0, high: 5.2 },
    { parameter: 'Triglycerides', unit: 'mmol/L', refRange: '< 1.7', low: 0, high: 1.7 },
    { parameter: 'HDL Cholesterol', unit: 'mmol/L', refRange: '> 1.0', low: 1.0, high: 10 },
    { parameter: 'LDL Cholesterol', unit: 'mmol/L', refRange: '< 3.4', low: 0, high: 3.4 },
  ]},
  { code: 'CHM-04', name: 'Blood Glucose (RBS / FBS) & HbA1c', category: 'Clinical Chemistry', specimen: 'Fluoride / EDTA', priceKes: 1200, analytes: [
    { parameter: 'Blood Glucose (RBS/FBS)', unit: 'mmol/L', refRange: '3.9 - 7.8', low: 3.9, high: 7.8, critLow: 2.5, critHigh: 22.0 },
    { parameter: 'Glycated Hemoglobin (HbA1c)', unit: '%', refRange: '4.0 - 5.6', low: 4.0, high: 5.6 },
  ]},
  { code: 'CHM-05', name: 'Serum Uric Acid', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 650, analytes: [
    { parameter: 'Uric Acid', unit: 'umol/L', refRange: '150 - 420', low: 150, high: 420 },
  ]},
  { code: 'CHM-06', name: 'Bone & Mineral Panel (Ca, Mg, PO4)', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 1500, analytes: [
    { parameter: 'Serum Calcium (Total)', unit: 'mmol/L', refRange: '2.15 - 2.55', low: 2.15, high: 2.55, critLow: 1.6, critHigh: 3.2 },
    { parameter: 'Serum Magnesium', unit: 'mmol/L', refRange: '0.70 - 1.05', low: 0.70, high: 1.05 },
    { parameter: 'Inorganic Phosphate', unit: 'mmol/L', refRange: '0.80 - 1.45', low: 0.80, high: 1.45 },
  ]},
  { code: 'CHM-07', name: 'Pancreatic Enzymes (Amylase & Lipase)', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 1800, analytes: [
    { parameter: 'Serum Amylase', unit: 'U/L', refRange: '28 - 100', low: 28, high: 100, critHigh: 300 },
    { parameter: 'Serum Lipase', unit: 'U/L', refRange: '13 - 60', low: 13, high: 60, critHigh: 180 },
  ]},
  { code: 'CHM-08', name: 'Iron Studies (Iron, Ferritin, TIBC) & Vit B12/D', category: 'Clinical Chemistry', specimen: 'Plain / SST Serum', priceKes: 3500, analytes: [
    { parameter: 'Serum Iron', unit: 'umol/L', refRange: '10 - 30', low: 10, high: 30 },
    { parameter: 'Serum Ferritin', unit: 'ng/mL', refRange: '20 - 300', low: 20, high: 300 },
    { parameter: 'Vitamin B12', unit: 'pg/mL', refRange: '200 - 900', low: 200, high: 900 },
    { parameter: '25-OH Vitamin D', unit: 'ng/mL', refRange: '30 - 100', low: 30, high: 100 },
  ]},
  // CARDIAC & CRITICAL CARE
  { code: 'CRD-01', name: 'Cardiac Troponin I / T (High-Sensitivity)', category: 'Cardiac & Critical Care', specimen: 'Heparin / SST Serum', priceKes: 2800, analytes: [
    { parameter: 'Troponin I (hs-cTnI)', unit: 'ng/L', refRange: '< 19', low: 0, high: 19, critHigh: 100 },
  ]},
  { code: 'CRD-02', name: 'CK-MB, Total CK & LDH', category: 'Cardiac & Critical Care', specimen: 'Plain / SST Serum', priceKes: 2200, analytes: [
    { parameter: 'CK-MB', unit: 'U/L', refRange: '0 - 25', low: 0, high: 25, critHigh: 80 },
    { parameter: 'Total Creatine Kinase (CK)', unit: 'U/L', refRange: '30 - 200', low: 30, high: 200 },
    { parameter: 'LDH', unit: 'U/L', refRange: '140 - 280', low: 140, high: 280 },
  ]},
  { code: 'CRD-03', name: 'C-Reactive Protein (CRP) & Procalcitonin', category: 'Cardiac & Critical Care', specimen: 'Plain / SST Serum', priceKes: 2500, analytes: [
    { parameter: 'C-Reactive Protein (CRP)', unit: 'mg/L', refRange: '< 5.0', low: 0, high: 5.0, critHigh: 100 },
    { parameter: 'Procalcitonin (PCT)', unit: 'ng/mL', refRange: '< 0.05', low: 0, high: 0.05, critHigh: 2.0 },
  ]},
  { code: 'CRD-04', name: 'Arterial Blood Gas (ABG) & Lactate', category: 'Cardiac & Critical Care', specimen: 'Heparinized Arterial Syringe', priceKes: 3000, analytes: [
    { parameter: 'Blood pH', unit: 'pH', refRange: '7.35 - 7.45', low: 7.35, high: 7.45, critLow: 7.20, critHigh: 7.60 },
    { parameter: 'pCO2', unit: 'mmHg', refRange: '35 - 45', low: 35, high: 45 },
    { parameter: 'pO2', unit: 'mmHg', refRange: '80 - 100', low: 80, high: 100, critLow: 55 },
    { parameter: 'HCO3- (Bicarbonate)', unit: 'mmol/L', refRange: '22 - 26', low: 22, high: 26 },
    { parameter: 'Serum Lactate', unit: 'mmol/L', refRange: '0.5 - 2.2', low: 0.5, high: 2.2, critHigh: 4.0 },
  ]},
  // ENDOCRINOLOGY & HORMONES
  { code: 'END-01', name: 'Thyroid Function Tests (TSH, Free T3, Free T4)', category: 'Endocrinology & Hormones', specimen: 'Plain / SST Serum', priceKes: 3200, analytes: [
    { parameter: 'TSH', unit: 'mIU/L', refRange: '0.40 - 4.20', low: 0.40, high: 4.20 },
    { parameter: 'Free T4 (FT4)', unit: 'pmol/L', refRange: '12.0 - 22.0', low: 12.0, high: 22.0 },
    { parameter: 'Free T3 (FT3)', unit: 'pmol/L', refRange: '3.1 - 6.8', low: 3.1, high: 6.8 },
  ]},
  { code: 'END-02', name: 'Pregnancy Test: Beta-hCG (Serum Quantitative / Urine)', category: 'Endocrinology & Hormones', specimen: 'Serum or Urine', priceKes: 1200, analytes: [
    { parameter: 'Urine / Serum hCG Screen', unit: 'Qualitative', refRange: 'Negative (Non-Pregnant)', qualAbnormal: ['positive', 'reactive'] },
    { parameter: 'Quantitative Beta-hCG', unit: 'mIU/mL', refRange: '< 5.0 (Non-Pregnant)', low: 0, high: 5.0 },
  ]},
  { code: 'END-03', name: 'Female Fertility Profile (FSH, LH, Prolactin, E2)', category: 'Endocrinology & Hormones', specimen: 'Plain / SST Serum', priceKes: 4500, analytes: [
    { parameter: 'FSH', unit: 'mIU/mL', refRange: '3.5 - 12.5 (Follicular)' },
    { parameter: 'LH', unit: 'mIU/mL', refRange: '2.4 - 12.6 (Follicular)' },
    { parameter: 'Prolactin', unit: 'ng/mL', refRange: '4.8 - 23.3', low: 4.8, high: 23.3 },
    { parameter: 'Estradiol (E2)', unit: 'pg/mL', refRange: '12.5 - 166' },
  ]},
  { code: 'END-04', name: 'Testosterone (Total) & Cortisol', category: 'Endocrinology & Hormones', specimen: 'Morning Plain Serum', priceKes: 2800, analytes: [
    { parameter: 'Total Testosterone', unit: 'nmol/L', refRange: '8.6 - 29.0 (Male)' },
    { parameter: 'Morning Serum Cortisol', unit: 'nmol/L', refRange: '171 - 536', low: 171, high: 536 },
  ]},
  // MICROBIOLOGY & CULTURE/SENSITIVITY
  { code: 'MIC-01', name: 'Urine Culture & Antimicrobial Sensitivity (C&S)', category: 'Microbiology & C&S', specimen: 'Sterile Mid-Stream Urine', priceKes: 1500, analytes: [
    { parameter: 'Culture Growth (24-48h)', unit: 'CFU/mL', refRange: 'No Significant Growth', qualAbnormal: ['isolated', 'growth', 'e. coli', 'klebsiella', 'staph', 'proteus', 'pseudomonas', 'candida'] },
    { parameter: 'Isolated Organism', unit: 'Species', refRange: 'None' },
    { parameter: 'Sensitive Antibiotics (S)', unit: 'Disk Diffusion', refRange: 'N/A' },
    { parameter: 'Resistant Antibiotics (R)', unit: 'Disk Diffusion', refRange: 'N/A' },
  ]},
  { code: 'MIC-02', name: 'Blood Culture & Sensitivity (Aerobic/Anaerobic)', category: 'Microbiology & C&S', specimen: 'Blood Culture Bottle', priceKes: 2500, analytes: [
    { parameter: 'Blood Culture Status (5 Days)', unit: 'Culture', refRange: 'No Growth after 5 Days', qualAbnormal: ['positive', 'isolated', 'growth', 'cocci', 'bacilli'] },
    { parameter: 'Organism & Antibiogram', unit: 'Sensitivity', refRange: 'N/A' },
  ]},
  { code: 'MIC-03', name: 'High Vaginal Swab (HVS) Microscopy & C&S', category: 'Microbiology & C&S', specimen: 'Sterile Vaginal Swab', priceKes: 1200, analytes: [
    { parameter: 'Wet Mount (Trichomonas / Clue Cells)', unit: 'Microscopy', refRange: 'None Seen', qualAbnormal: ['seen', 'positive', 'trichomonas', 'clue'] },
    { parameter: 'Gram Stain / Yeast / Pus Cells', unit: 'Microscopy', refRange: 'Normal Flora / <5 Pus', qualAbnormal: ['candida', 'yeast', 'diplococci', 'many', '+++'] },
    { parameter: 'Culture & Sensitivity', unit: 'C&S', refRange: 'Normal Vaginal Flora' },
  ]},
  { code: 'MIC-04', name: 'Wound / Pus / Throat / Ear Swab Gram & C&S', category: 'Microbiology & C&S', specimen: 'Sterile Transport Swab', priceKes: 1500, analytes: [
    { parameter: 'Gram Stain Microscopy', unit: 'Microscopy', refRange: 'No Organisms Seen', qualAbnormal: ['gram positive', 'gram negative', 'cocci', 'rods'] },
    { parameter: 'Culture & Antibiogram (S / R)', unit: 'C&S', refRange: 'No Pathogen Isolated' },
  ]},
  { code: 'MIC-05', name: 'Sputum AFB (ZN Stain) & GeneXpert MTB/RIF', category: 'Microbiology & C&S', specimen: 'Early Morning Sputum', priceKes: 1500, analytes: [
    { parameter: 'ZN Stain for Acid-Fast Bacilli (AFB)', unit: 'Microscopy', refRange: 'No AFB Seen', qualAbnormal: ['seen', 'positive', '1+', '2+', '3+'] },
    { parameter: 'GeneXpert MTB / Rifampicin Resistance', unit: 'PCR', refRange: 'MTB Not Detected', qualAbnormal: ['detected', 'rif resistance'] },
  ]},
  // PARASITOLOGY, URINE & STOOL
  { code: 'PAR-01', name: 'Malaria Microscopy (Blood Slide) & Rapid RDT', category: 'Parasitology, Urine & Stool', specimen: 'EDTA / Capillary Blood', priceKes: 350, analytes: [
    { parameter: 'Malaria Parasite Microscopy (BS)', unit: 'Microscopy', refRange: 'No MPS Seen', qualAbnormal: ['positive', 'seen', '+', 'falciparum', 'vivax', 'trophozoites'] },
    { parameter: 'Parasite Density', unit: 'parasites/uL', refRange: '0', low: 0, high: 0 },
    { parameter: 'Malaria RDT (Pf / Pan)', unit: 'Rapid Test', refRange: 'Negative', qualAbnormal: ['positive', 'reactive'] },
  ]},
  { code: 'PAR-02', name: 'Complete Urinalysis (Dipstick & Microscopy)', category: 'Parasitology, Urine & Stool', specimen: 'Sterile Urine Container', priceKes: 400, analytes: [
    { parameter: 'Color & Appearance', unit: 'Physical', refRange: 'Pale Yellow / Clear', qualAbnormal: ['turbid', 'cloudy', 'bloody', 'red'] },
    { parameter: 'Protein / Glucose / Ketones', unit: 'Dipstick', refRange: 'Negative', qualAbnormal: ['+', 'trace', 'positive'] },
    { parameter: 'Leukocytes / Nitrites / Blood', unit: 'Dipstick', refRange: 'Negative', qualAbnormal: ['+', 'positive'] },
    { parameter: 'Pus Cells (WBC)', unit: '/HPF', refRange: '0 - 5', low: 0, high: 5 },
    { parameter: 'RBCs / Casts / Crystals / Yeast', unit: '/HPF', refRange: 'Nil / Occasional', qualAbnormal: ['many', 'numerous', '++', '+++'] },
  ]},
  { code: 'PAR-03', name: 'Stool Analysis (Ova & Cysts + Occult Blood)', category: 'Parasitology, Urine & Stool', specimen: 'Clean Stool Container', priceKes: 450, analytes: [
    { parameter: 'Macroscopy (Consistency / Mucus / Blood)', unit: 'Physical', refRange: 'Formed / Brown / Nil', qualAbnormal: ['watery', 'mucoid', 'bloody'] },
    { parameter: 'Microscopy (Ova, Cysts & Trophozoites)', unit: 'Microscopy', refRange: 'No Ova or Cysts Seen', qualAbnormal: ['cysts', 'ova', 'entamoeba', 'giardia', 'ascaris', 'hookworm', 'seen'] },
    { parameter: 'Fecal Occult Blood (FOB)', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive'] },
  ]},
  // SEROLOGY & IMMUNOLOGY
  { code: 'SER-01', name: 'HIV 1/2 Rapid Screening (Determine / First Response)', category: 'Serology & Immunology', specimen: 'Whole Blood / Serum', priceKes: 300, analytes: [
    { parameter: 'HIV 1/2 Antibody/Antigen', unit: 'Rapid Test', refRange: 'Non-Reactive', qualAbnormal: ['reactive', 'positive'] },
  ]},
  { code: 'SER-02', name: 'Hepatitis Profile (HBsAg, Anti-HCV, Anti-HAV)', category: 'Serology & Immunology', specimen: 'Plain / SST Serum', priceKes: 1200, analytes: [
    { parameter: 'Hepatitis B Surface Antigen (HBsAg)', unit: 'Rapid / ELISA', refRange: 'Non-Reactive', qualAbnormal: ['reactive', 'positive'] },
    { parameter: 'Hepatitis C Antibody (Anti-HCV)', unit: 'Rapid / ELISA', refRange: 'Non-Reactive', qualAbnormal: ['reactive', 'positive'] },
  ]},
  { code: 'SER-03', name: 'Syphilis Serology (VDRL / RPR & TPHA)', category: 'Serology & Immunology', specimen: 'Plain / SST Serum', priceKes: 500, analytes: [
    { parameter: 'VDRL / RPR Screen', unit: 'Qualitative', refRange: 'Non-Reactive', qualAbnormal: ['reactive', 'positive'] },
    { parameter: 'TPHA Confirmatory', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive', 'reactive'] },
  ]},
  { code: 'SER-04', name: 'Typhoid (Widal / Salmonella Ag) & Brucella (BAT)', category: 'Serology & Immunology', specimen: 'Plain / SST Serum', priceKes: 800, analytes: [
    { parameter: 'Salmonella Typhi O / H Titre', unit: 'Titre', refRange: '< 1:80', qualAbnormal: ['1:160', '1:320', 'reactive', 'positive'] },
    { parameter: 'Brucella Abortus / Melitensis (BAT)', unit: 'Titre', refRange: '< 1:80', qualAbnormal: ['1:160', '1:320', 'reactive', 'positive'] },
  ]},
  { code: 'SER-05', name: 'H. Pylori Antigen (Stool) / Antibody (Serum)', category: 'Serology & Immunology', specimen: 'Stool or Serum', priceKes: 700, analytes: [
    { parameter: 'H. Pylori Antigen', unit: 'Qualitative', refRange: 'Negative', qualAbnormal: ['positive', 'reactive'] },
  ]},
  { code: 'SER-06', name: 'Autoimmune & Rheumatology (RF, ASO Titre, ANA)', category: 'Serology & Immunology', specimen: 'Plain / SST Serum', priceKes: 2200, analytes: [
    { parameter: 'Rheumatoid Factor (RF)', unit: 'IU/mL', refRange: '< 14 / Negative', qualAbnormal: ['positive', 'reactive'] },
    { parameter: 'ASO Titre', unit: 'IU/mL', refRange: '< 200', low: 0, high: 200 },
    { parameter: 'Antinuclear Antibody (ANA)', unit: 'Screen', refRange: 'Negative', qualAbnormal: ['positive', 'reactive'] },
  ]},
  // TUMOR MARKERS & MOLECULAR
  { code: 'TUM-01', name: 'Prostate Specific Antigen (Total & Free PSA)', category: 'Tumor Markers & Molecular', specimen: 'Plain / SST Serum', priceKes: 2200, analytes: [
    { parameter: 'Total PSA', unit: 'ng/mL', refRange: '0.0 - 4.0', low: 0, high: 4.0, critHigh: 20 },
    { parameter: 'Free PSA', unit: 'ng/mL', refRange: '> 0.9' },
  ]},
  { code: 'TUM-02', name: 'Oncology Markers (CA-125, CEA, AFP, CA 19-9)', category: 'Tumor Markers & Molecular', specimen: 'Plain / SST Serum', priceKes: 4500, analytes: [
    { parameter: 'CA-125 (Ovarian)', unit: 'U/mL', refRange: '< 35', low: 0, high: 35 },
    { parameter: 'CEA (Colorectal/GI)', unit: 'ng/mL', refRange: '< 5.0', low: 0, high: 5.0 },
    { parameter: 'AFP (Hepatic/Germ Cell)', unit: 'ng/mL', refRange: '< 10.0', low: 0, high: 10.0 },
  ]},
  { code: 'MOL-01', name: 'CSF / Ascitic / Pleural Fluid Analysis', category: 'Tumor Markers & Molecular', specimen: 'Sterile Body Fluid Tube', priceKes: 2000, analytes: [
    { parameter: 'Appearance & Cell Count (WBC/RBC)', unit: 'cells/uL', refRange: 'Clear / < 5 WBC', qualAbnormal: ['turbid', 'xanthochromic', 'bloody'] },
    { parameter: 'Fluid Protein & Glucose', unit: 'g/L & mmol/L', refRange: 'Protein 0.15-0.45 / Gluc >2.5' },
    { parameter: 'Gram Stain, India Ink & Culture', unit: 'Microbiology', refRange: 'No Organisms Seen', qualAbnormal: ['positive', 'seen', 'cryptococcus'] },
  ]},
];