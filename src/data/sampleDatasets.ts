export interface SampleDatasetPreset {
  id: string;
  name: string;
  fileName: string;
  domain: string;
  description: string;
  suggestedGoal: string;
  highlights: string[];
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDatasetPreset[] = [
  {
    id: 'telecom-churn',
    name: 'Telecom Customer Churn',
    fileName: 'telecom_customer_churn.csv',
    domain: 'SaaS / Telecom Retention',
    description:
      '40 customer subscription records with tenure, contract type, usage metrics, support tickets, currency-formatted charges, sentinel missing values ("N/A"), whitespace inconsistencies, and churn status.',
    suggestedGoal: 'Predict which customers are at highest risk of churning and identify actionable retention levers.',
    highlights: ['Binary Classification', 'Mixed Quality Issues', 'Currency Strings', 'Duplicate Row'],
    csvContent: `customer_id,signup_date,plan_tier,contract_type,tenure_months,monthly_charge,total_spend,support_tickets_90d,avg_monthly_gb,nps_score,autopay_enabled,region,churned
CUST-1001,2024-01-15,Pro,Monthly,24,$89.00,$2136.00,1,48.5,8,Yes,North,No
CUST-1002,2024-02-03,Basic,Monthly,3,$29.00,$87.00,5,12.1,3,No,south,Yes
CUST-1003,2023-06-19,Enterprise,Annual,36,$249.00,$8964.00,0,185.0,9,Yes,West,No
CUST-1004,2024-05-11,Basic,Monthly,2,$29.00,$58.00,4,8.4,2,No,East,Yes
CUST-1005,2023-11-22,Pro,Annual,18,$89.00,$1602.00,1,62.3,N/A,Yes, North ,No
CUST-1006,2024-07-08,Basic,Monthly,1,$29.00,$29.00,6,5.2,1,No,South,Yes
CUST-1007,2023-03-14,Enterprise,Two-Year,42,$249.00,$10458.00,0,210.4,10,Yes,West,No
CUST-1008,2024-03-29,Pro,Monthly,6,$89.00,$534.00,3,31.0,5,No,East,Yes
CUST-1009,2023-09-02,Pro,Annual,21,$89.00,$1869.00,1,58.8,8,Yes,North,No
CUST-1010,2024-06-17,Basic,Monthly,4,$29.00,N/A,4,15.3,4,No,South,Yes
CUST-1011,2022-12-01,Enterprise,Two-Year,48,$249.00,$11952.00,1,245.6,9,Yes,west,No
CUST-1012,2024-04-05,Pro,Monthly,5,$89.00,$445.00,5,22.4,3,No,North,Yes
CUST-1013,2023-08-21,Basic,Annual,22,$24.00,$528.00,0,19.7,8,Yes,East,No
CUST-1014,2024-01-30,Pro,Monthly,8,$89.00,$712.00,2,44.1,6,Yes,South,No
CUST-1015,2024-08-12,Basic,Monthly,2,$29.00,$58.00,7,6.0,2,No,East,Yes
CUST-1016,2023-04-10,Enterprise,Annual,34,$249.00,$8466.00,0,192.0,9,Yes,West,No
CUST-1017,2024-02-18,Pro,Monthly,7,$89.00,$623.00,4,29.5,4,No,North,Yes
CUST-1018,2023-10-09,Basic,Annual,19,$24.00,$456.00,1,24.2,7,Yes,South,No
CUST-1019,2023-01-25,Pro,Two-Year,39,$79.00,$3081.00,0,71.8,9,Yes,West,No
CUST-1020,2024-07-22,Basic,Monthly,3,$29.00,$87.00,3,11.0,5,No,East,No
CUST-1021,2024-05-03,Pro,Monthly,5,$89.00,$445.00,6,18.2,2,No,South,Yes
CUST-1022,2023-07-14,Enterprise,Two-Year,32,$249.00,$7968.00,0,204.3,10,Yes,North,No
CUST-1023,2024-03-11,Basic,Monthly,6,$29.00,$174.00,2,16.5,6,Yes,West,No
CUST-1024,2023-12-04,Pro,Annual,16,$89.00,$1424.00,1,55.0,8,Yes,East,No
CUST-1025,2024-06-28,Basic,Monthly,2,$29.00,$58.00,5,7.9,3,No,North,Yes
CUST-1026,2023-05-19,Enterprise,Annual,30,$249.00,$7470.00,1,176.2,9,Yes,South,No
CUST-1027,2024-04-27,Pro,Monthly,4,$89.00,$356.00,4,25.0,4,No,West,Yes
CUST-1028,2023-11-08,Basic,Annual,17,$24.00,$408.00,0,21.4,8,Yes,East,No
CUST-1029,2024-01-09,Pro,Monthly,9,$89.00,$801.00,2,49.8,7,Yes,North,No
CUST-1030,2024-08-01,Basic,Monthly,1,$29.00,$29.00,8,4.1,1,No,South,Yes
CUST-1031,2022-10-12,Enterprise,Two-Year,50,$249.00,$12450.00,0,260.0,10,Yes,West,No
CUST-1032,2024-03-04,Pro,Monthly,6,$89.00,$534.00,3,33.7,5,No,East,No
CUST-1033,2023-09-25,Pro,Annual,20,$89.00,$1780.00,1,60.2,8,Yes,North,No
CUST-1034,2024-05-29,Basic,Monthly,3,$29.00,null,5,9.3,3,No,South,Yes
CUST-1035,2023-02-11,Enterprise,Two-Year,44,$249.00,$10956.00,0,228.5,9,Yes,West,No
CUST-1036,2024-07-03,Pro,Monthly,2,$89.00,$178.00,5,19.1,2,No,East,Yes
CUST-1037,2023-08-06,Basic,Annual,23,$24.00,$552.00,0,23.8,8,Yes,North,No
CUST-1038,2024-02-25,Pro,Monthly,8,$89.00,$712.00,1,51.0,7,Yes,South,No
CUST-1039,2024-06-09,Basic,Monthly,4,$29.00,$116.00,4,13.6,4,No,West,Yes
CUST-1039,2024-06-09,Basic,Monthly,4,$29.00,$116.00,4,13.6,4,No,West,Yes`,
  },
  {
    id: 'retail-forecasting',
    name: 'Retail Demand & Revenue',
    fileName: 'retail_daily_sales.csv',
    domain: 'Retail & Supply Chain Forecasting',
    description:
      'Daily store-level retail sales with date stamps, promotional flags, weather, foot traffic, discounts, basket value, and unit demand — ideal for forecasting, regression, and promotion lift analysis.',
    suggestedGoal: 'Forecast daily revenue and quantify the incremental effect of promotions and discounts on demand.',
    highlights: ['Time-Series Forecasting', 'Regression', 'Skewed Outliers', 'Temporal Split Needed'],
    csvContent: `record_id,date,store_region,store_format,promo_active,discount_pct,foot_traffic,avg_temp_c,weekend_flag,units_sold,gross_revenue_usd,customer_complaints
R-001,2025-01-01,Metro-North,Flagship,1,15%,1820,6.2,0,640,28800,2
R-002,2025-01-02,Metro-North,Flagship,1,15%,1610,5.8,0,575,25300,1
R-003,2025-01-03,Metro-North,Flagship,0,0%,1240,7.1,0,390,19500,0
R-004,2025-01-04,Metro-North,Flagship,0,0%,2150,8.0,1,710,36210,3
R-005,2025-01-05,Metro-North,Flagship,0,0%,2020,7.5,1,670,33500,1
R-006,2025-01-06,Metro-North,Flagship,0,5%,1120,6.9,0,355,17040,0
R-007,2025-01-07,Metro-North,Flagship,0,5%,1180,6.4,0,372,17856,1
R-008,2025-01-08,Metro-North,Flagship,1,20%,2340,5.5,0,890,35600,2
R-009,2025-01-09,Metro-North,Flagship,1,20%,2290,5.9,0,865,34600,2
R-010,2025-01-10,Metro-North,Flagship,1,20%,2410,6.5,0,910,36400,1
R-011,2025-01-11,Metro-North,Flagship,1,20%,3120,7.2,1,1240,49600,4
R-012,2025-01-12,Metro-North,Flagship,1,20%,2980,7.8,1,1190,47600,3
R-013,2025-01-13,Metro-North,Flagship,0,0%,1090,8.4,0,340,17000,0
R-014,2025-01-14,Metro-North,Flagship,0,0%,1150,9.1,0,360,18000,1
R-015,2025-01-15,Metro-North,Flagship,0,0%,1210,8.8,0,382,19100,0
R-016,2025-01-16,Metro-North,Flagship,0,10%,1490,8.2,0,510,22950,1
R-017,2025-01-17,Metro-North,Flagship,0,10%,1540,7.9,0,525,23625,1
R-018,2025-01-18,Metro-North,Flagship,0,10%,2380,9.5,1,840,37800,2
R-019,2025-01-19,Metro-North,Flagship,0,10%,2260,10.0,1,795,35775,1
R-020,2025-01-20,Metro-North,Flagship,0,0%,1130,9.4,0,350,17500,0
R-021,2025-01-21,Metro-North,Flagship,0,0%,1195,9.0,0,378,18900,0
R-022,2025-01-22,Metro-North,Flagship,1,25%,2890,8.5,0,1150,43125,3
R-023,2025-01-23,Metro-North,Flagship,1,25%,2950,8.1,0,1185,44437,2
R-024,2025-01-24,Metro-North,Flagship,1,25%,3100,7.7,0,1260,47250,3
R-025,2025-01-25,Metro-North,Flagship,1,25%,4950,8.9,1,2480,93000,9
R-026,2025-01-26,Metro-North,Flagship,1,25%,3640,9.3,1,1510,56625,4
R-027,2025-01-27,Metro-North,Flagship,0,0%,1060,9.8,0,325,16250,0
R-028,2025-01-28,Metro-North,Flagship,0,0%,1140,10.2,0,362,18100,1
R-029,2025-01-29,Metro-North,Flagship,0,0%,1225,10.6,0,395,19750,0
R-030,2025-01-30,Metro-North,Flagship,0,5%,1310,11.1,0,430,20425,1`,
  },
  {
    id: 'credit-risk',
    name: 'Credit Risk & Loan Default',
    fileName: 'credit_risk_applications.csv',
    domain: 'FinTech & Credit Underwriting',
    description:
      'Loan underwriting records containing applicant demographics, income, debt-to-income ratio, credit score, loan purpose, free-text underwriter notes, missing credit histories, and default outcomes.',
    suggestedGoal: 'Build an explainable credit default risk model while checking fairness and handling missing credit bureau scores.',
    highlights: ['Imbalanced Risk', 'Free Text Column', 'Fairness / Proxy Attributes', 'Explainability Needed'],
    csvContent: `application_id,annual_income,employment_years,debt_to_income,credit_score,loan_amount,interest_rate,loan_purpose,home_ownership,previous_defaults,underwriter_notes,defaulted
APP-501,72000,6,0.22,740,15000,8.5,debt_consolidation,MORTGAGE,0,"Strong repayment history and stable employment",0
APP-502,38000,1,0.48,585,12000,19.4,credit_card,RENT,1,"High utilization and recent delinquency on revolving accounts",1
APP-503,95000,10,0.18,780,25000,6.9,home_improvement,OWN,0,"Low leverage; verified liquid reserves",0
APP-504,44000,2,0.39,620,18000,16.2,small_business,RENT,0,"Startup cash flow volatile; thin credit file",1
APP-505,61000,4,0.29,690,10000,11.5,debt_consolidation,MORTGAGE,0,"Consistent income; moderate revolving balance",0
APP-506,29500,0.5,0.56,,8500,22.8,medical,RENT,2,"No bureau score returned; urgent medical expense financing",1
APP-507,118000,12,0.15,805,35000,6.2,home_improvement,OWN,0,"Prime borrower; long tenure with primary employer",0
APP-508,52000,3,0.35,650,14000,14.0,auto,RENT,0,"Acceptable DTI; minor late payment 3 years ago",0
APP-509,41000,1.5,0.44,605,16000,18.9,debt_consolidation,RENT,1,"Requested high loan relative to net income",1
APP-510,83000,8,0.24,725,20000,9.2,major_purchase,MORTGAGE,0,"Solid credit profile; verified W2 income",0
APP-511,34000,2,0.51,590,9000,21.0,credit_card,RENT,1,"Repeated balance transfers; elevated default risk",1
APP-512,67000,5,0.27,705,12500,10.8,debt_consolidation,MORTGAGE,0,"Steady paycheck; paying down consolidated cards",0
APP-513,142000,15,0.12,815,40000,5.9,small_business,OWN,0,"Established profitable practice with strong collateral",0
APP-514,47500,3,0.41,,11000,16.8,moving,RENT,0,"Bureau timeout during pull; manual income verification completed",0
APP-515,58000,5,0.31,675,15500,12.4,debt_consolidation,MORTGAGE,0,"Stable profile; moderate DTI",0
APP-516,31000,0.8,0.59,560,13000,24.5,other,RENT,2,"Multiple recent credit inquiries and prior charge-off",1
APP-517,76000,7,0.21,750,18000,8.1,home_improvement,MORTGAGE,0,"Low debt burden; clean payment record",0
APP-518,49000,2,0.38,635,10000,15.3,auto,RENT,0,"Short tenure at current job; modest savings",0
APP-519,88000,9,0.20,760,22000,7.8,debt_consolidation,OWN,0,"Very low risk score; verified assets",0
APP-520,39500,1,0.46,600,14500,19.9,small_business,RENT,1,"High debt load and seasonal revenue uncertainty",1
APP-521,64000,6,0.26,710,16000,10.2,debt_consolidation,MORTGAGE,0,"Good repayment history",0
APP-522,55000,4,0.33,665,12000,13.1,medical,RENT,0,"Steady employment; manageable installment burden",0
APP-523,105000,11,0.16,790,30000,6.5,home_improvement,OWN,0,"Prime credit tier; zero derogatory marks",0
APP-524,43000,2,0.43,615,15000,17.5,credit_card,RENT,0,"Rising utilization over past 6 months",1
APP-525,71000,7,0.25,730,17500,8.9,major_purchase,MORTGAGE,0,"Strong credit score and healthy DTI",0`,
  },
];
