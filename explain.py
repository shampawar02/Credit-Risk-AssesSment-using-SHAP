
"""Optimized SHAP explanations for credit risk model."""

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
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    return X_train.sample(
        size,
        random_state=42
    ).reset_index(drop=True)


def explain(model, background, applicant):

    columns = list(applicant.columns)

    data = pd.concat(
        [applicant, background[columns]],
        ignore_index=True
    )

    # Encode categorical features
    categories = {}

    for col in CATEGORICAL:
        codes, categories[col] = pd.factorize(data[col])
        data[col] = codes

    matrix = data.to_numpy(dtype=float)

    def predict(rows):

        frame = pd.DataFrame(rows, columns=columns)

        for col in CATEGORICAL:
            frame[col] = np.asarray(categories[col])[
                frame[col].astype(int)
            ]

        return model.predict_proba(frame)[:, 1]

    # Smaller background for faster explanations
    masker = shap.maskers.Independent(
        matrix[1:],
        max_samples=20
    )

    # Faster approximate SHAP explainer
    explainer = shap.PermutationExplainer(
        predict,
        masker
    )

    # 5 permutations for 11 features = 115 evaluations
    max_evals = (2 * len(columns) + 1) * 5

    result = explainer(
        matrix[:1],
        max_evals=max_evals
    )

    contributions = [
        {
            "feature": col,
            "contribution": float(value)
        }
        for col, value in zip(
            columns,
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
