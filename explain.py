"""SHAP explanations for the deployed (calibrated) credit risk model."""
import numpy as np
import pandas as pd
import shap
from sklearn.model_selection import train_test_split

CATEGORICAL = [
    "person_home_ownership",
    "loan_intent",
    "loan_grade",
    "cb_person_default_on_file",
]


def load_background(path="credit_risk_dataset.csv", size=100):
    """Sample of training applicants that every applicant is compared against.

    The cleaning and split steps repeat those in Credit_Risk.ipynb.
    """
    df = pd.read_csv(path).drop_duplicates()
    df = df[df["person_age"].between(18, 100)]
    df = df[(df["person_emp_length"] <= df["person_age"]) & (df["person_emp_length"] <= 60)]
    df = df[df["loan_amnt"] > 0]

    X = df.drop(columns="loan_status")
    y = df["loan_status"]
    X_train, _, _, _ = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    return X_train.sample(size, random_state=42).reset_index(drop=True)


def explain(model, background, applicant):
    """Return how much each input moved this applicant's default probability.

    `applicant` is a one-row DataFrame. base_value plus all contributions
    equals the probability that the model returns for the applicant.
    """
    columns = list(applicant.columns)
    data = pd.concat([applicant, background[columns]], ignore_index=True)

    # SHAP works on a numeric matrix, so text columns become integer codes.
    categories = {}
    for col in CATEGORICAL:
        codes, categories[col] = pd.factorize(data[col])
        data[col] = codes
    matrix = data.to_numpy(dtype=float)

    def predict(rows):
        frame = pd.DataFrame(rows, columns=columns)
        for col in CATEGORICAL:
            frame[col] = np.asarray(categories[col])[frame[col].astype(int)]
        return model.predict_proba(frame)[:, 1]

    masker = shap.maskers.Independent(matrix[1:], max_samples=len(background))
    explainer = shap.explainers.Exact(predict, masker)
    result = explainer(matrix[:1], silent=True)

    contributions = [
        {"feature": col, "contribution": float(shap_value)}
        for col, shap_value in zip(columns, result.values[0])
    ]
    contributions.sort(key=lambda c: abs(c["contribution"]), reverse=True)

    return {
        "base_value": float(np.ravel(result.base_values)[0]),
        "contributions": contributions,
    }
