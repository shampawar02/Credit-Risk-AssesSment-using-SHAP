# Credit Risk Assessment using SHAP

An ML-based web application that predicts the probability of loan default and classifies applicants based on their credit risk. The project uses Machine Learning and SHAP (SHapley Additive exPlanations) to support model predictions and explain feature contributions.

## Live Demo

**Try the application:** [https://credit-risk-assessment-using-shap-732u.onrender.com](https://credit-risk-assessment-using-shap-732u.onrender.com)

## Project Overview

Credit risk assessment helps financial institutions evaluate the possibility that a borrower may fail to repay a loan.

This project analyzes applicant details, loan information, and credit history to predict the probability of loan default. It also uses a decision threshold to classify applicants into risk categories.

## Features

- Predicts loan default probability.
- Classifies applicants as Low Risk or High Risk based on the model threshold.
- Uses applicant, loan, and credit history information.
- Provides model interpretability using SHAP.
- Interactive web interface for entering applicant details.
- REST API powered by FastAPI.

## Input Features

The application accepts the following information:

### Applicant Details

- Age
- Annual Income
- Home Ownership
- Employment Length

### Loan Details

- Loan Purpose
- Loan Grade
- Loan Amount
- Interest Rate
- Loan-to-Income Ratio

### Credit History

- Previous Default
- Credit History Length

## Technologies Used

- **Programming Language:** Python
- **Machine Learning:** Scikit-learn, XGBoost
- **Data Processing:** Pandas, NumPy
- **Explainable AI:** SHAP
- **Backend:** FastAPI
- **Model Serialization:** Joblib
- **Deployment:** Render

## How It Works

1. User enters applicant and loan details.
2. Input data is processed using the trained preprocessing pipeline.
3. The machine learning model predicts the probability of loan default.
4. The predicted probability is compared with the selected decision threshold.
5. The application displays the risk classification.
6. SHAP helps explain the contribution of input features to the model prediction.

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/shampawar02/Credit-Risk-AssesSment-using-SHAP
```

### 2. Navigate to the project folder

```bash
cd Credit-Risk-AssesSment-using-SHAP
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

### 4. Activate the environment

**Windows:**

```bash
venv\Scripts\activate
```

### 5. Install dependencies

```bash
pip install -r requirements.txt
```

### 6. Start the application

```bash
uvicorn main:app --reload
```

Open your browser and visit:

[http://127.0.0.1:8000](http://127.0.0.1:8000)

## Project Structure

```text
Credit-Risk-Assessment-using-SHAP/
│
├── main.py
├── Credit_Risk.ipynb
├── credit_risk_dataset.csv
├── credit_risk_model.pkl
├── best_threshold.pkl
├── requirements.txt
├── render.yaml
├── runtime.txt
├── static/
└── .gitignore
```

## Important Note

The predicted default probability and risk classification are machine learning estimates. They are intended for educational and analytical purposes only and should not be considered an actual lending decision or financial advice.

## Author

**Sham Pawar**

- GitHub: [https://github.com/shampawar02](https://github.com/shampawar02)

---

If you find this project useful, consider giving the repository a star!
