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

    df = pd.read_csv(path).drop_duplicates()

    df = df[df["person_age"].between(18, 100)]
    df = df[
        (df["person_emp_length"] <= df["person_age"])
        & (df["person_emp_length"] <= 60)
    ]
    df = df[df["loan_amnt"] > 0]

    X = df.drop(columns="loan_status")
    y = df["loan_status"]

    X_train, _, _, _ = train_test_split(
        X, y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    return X_train.sample(
        size, random_state=42
    ).reset_index(drop=True)


def build_explainer(model, background):

    columns = list(background.columns)

    # Use a smaller background sample for faster explanations
    masker = shap.maskers.Independent(
        background[columns],
        max_samples=20
    )

    def predict(rows):
        frame = pd.DataFrame(rows, columns=columns)
        return model.predict_proba(frame)[:, 1]

    explainer = shap.PermutationExplainer(
        predict,
        masker
    )

    return explainer


def explain(explainer, applicant):

    # Five permutations for a balance of speed and stability
    max_evals = (2 * len(applicant.columns) + 1) * 5

    result = explainer(
        applicant,
        max_evals=max_evals
    )

    contributions = [
        {
            "feature": col,
            "contribution": float(value)
        }
        for col, value in zip(
            applicant.columns,
            result.values[0]
        )
    ]

    contributions.sort(
        key=lambda x: abs(x["contribution"]),
        reverse=True
    )

    return {
        "base_value": float(
            np.ravel(result.base_values)[0]
        ),
        "contributions": contributions
    }
