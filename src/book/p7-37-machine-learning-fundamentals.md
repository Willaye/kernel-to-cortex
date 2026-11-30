# Chapter 37: Machine Learning Fundamentals

Most of the software you have written so far follows rules you typed yourself. A NestJS guard checks a role. A Flutter form checks that a phone number has eleven digits. A SQL query keeps donors within 10 km. Some problems refuse to fit into rules like these. What exactly makes an SMS a scam? Which donor is likely to answer a blood request at 2 a.m.? How many packs of a flu medicine will a Pillpoint pharmacy sell next Saturday? You could try to write the `if` statements, but there would be thousands of them, they would contradict each other, and they would go out of date the moment scammers changed their wording.

Machine learning (ML) is the alternative. Instead of writing the rules, you collect examples of the past (messages labelled "scam" or "safe", donors who did or did not respond) and let an algorithm find the pattern. The result is a **model**: a function that takes new input and returns a prediction. Large language models get the headlines, but classic ML still runs fraud checks, recommendation lists, demand forecasts and spam filters all over the world, because it is cheap, fast, explainable and often more accurate on table-shaped data. It is also the foundation for everything in the rest of this part of the book: the vocabulary (features, loss, overfitting, precision, recall, validation) is the same when you evaluate an LLM in Chapter 43.

This chapter builds on the maths from Chapter 36 (The AI Landscape and the Maths You Need). We start with the question "what is a model?", go through every step of a real ML project with pandas and scikit-learn, write linear regression from scratch, compare the main algorithms, learn to measure them honestly, and finish by building and serving a scam SMS classifier that becomes the baseline for ScamShield AI.

**What you will learn in this chapter**

- What a model, a feature, a label and training really mean
- The ML workflow from problem definition to a model running in production
- Loading, cleaning and exploring data with pandas
- Feature engineering: encoding, scaling, dates and text (bag of words, TF-IDF)
- Train, validation and test sets, and how data leakage silently ruins models
- Regression: linear regression from scratch with NumPy, then with scikit-learn
- Classification: logistic regression, k-NN, decision trees, random forests, gradient boosting (XGBoost), SVMs and Naive Bayes
- Unsupervised learning: k-means clustering and PCA
- Metrics: MAE, MSE, RMSE, R², accuracy, precision, recall, F1, ROC-AUC, confusion matrix, and which to choose
- Overfitting, underfitting, the bias-variance trade-off and regularisation
- Cross-validation, hyperparameter tuning and imbalanced data
- scikit-learn pipelines, saving models and serving them with FastAPI
- A complete scam SMS classifier (TF-IDF + logistic regression) for ScamShield AI

> **Analogy:** Training a model is like a student preparing for a board exam. The **training set** is the practice book she studies from. The **validation set** is the mock exam her teacher uses to decide how she should study. The **test set** is the real exam, sealed until the very end. A student who memorises the answers in the practice book scores 100% at home and fails the real exam: that is **overfitting**. A student who barely opens the book fails both: that is **underfitting**. We will come back to this student many times.

## 37.1 What machine learning is

### Rules versus learning

In traditional programming, you give the computer **rules** and **data**, and it gives you **answers**. In machine learning, you give the computer **data** and **answers** (examples), and it gives you the **rules** (a model).

```text
Traditional programming

   rules  ──┐
            ├──▶  program  ──▶  answers
   data   ──┘

Machine learning (training)

   data     ──┐
              ├──▶  learning algorithm  ──▶  model (learned rules)
   answers  ──┘

Machine learning (prediction, also called inference)

   new data ──▶  model  ──▶  predicted answer
```

> **The problem it solved:** In the 1950s, Arthur Samuel at IBM wrote a checkers program that improved by playing against itself, and in 1959 he described this as giving computers "the ability to learn without being explicitly programmed". He used the phrase **machine learning**. For decades, the main alternative was **expert systems**: humans wrote thousands of `if-then` rules by hand. They were expensive to build, brittle when the world changed and impossible to maintain at scale. As data became cheap to store and computers became fast, learning patterns from examples beat writing rules by hand in task after task: spam filtering, credit scoring, search ranking, speech recognition and, later, image recognition and language.

### The vocabulary

Every ML conversation uses the same small set of words. Learn them now; the rest of the chapter depends on them.

| Term | Meaning | BloodBridge example |
|---|---|---|
| **Example** (row, sample, observation) | One item from the past | One blood request sent to one donor |
| **Feature** (input, variable, column, `X`) | A measurable property of an example | Distance in km, days since last donation |
| **Label** (target, output, `y`) | The answer you want to predict | Did the donor respond? (1 or 0) |
| **Dataset** | A table of examples with features and (often) labels | 5,000 past request-donor pairs |
| **Model** | A function learned from data: features in, prediction out | `predict(distance, days, ...) → 0.73` |
| **Training** (fitting) | Adjusting the model's internal numbers to fit the examples | `model.fit(X_train, y_train)` |
| **Parameters** (weights) | The numbers the model learns by itself | The slope of a line, the splits of a tree |
| **Hyperparameters** | Settings *you* choose before training | Tree depth, learning rate, `C` |
| **Inference** (prediction) | Using a trained model on new data | Scoring donors for a new request |
| **Loss** (cost, error) | A number measuring how wrong the model is | Average squared error |

By convention, the feature table is a capital `X` (a matrix: many rows, many columns) and the labels are a small `y` (a vector: one value per row). You saw matrices and vectors in Chapter 36.

```text
                 X  (features)                      y (label)
   ┌─────────────┬──────────────────┬───────────┐   ┌───────────┐
   │ distance_km │ days_since_donat │ past_rate │   │ responded │
   ├─────────────┼──────────────────┼───────────┤   ├───────────┤
   │        3.41 │              437 │      0.48 │   │         0 │
   │        1.20 │              120 │      0.81 │   │         1 │
   │        7.11 │              293 │      0.19 │   │         0 │
   └─────────────┴──────────────────┴───────────┘   └───────────┘
        one row = one example         one value per row
```

> **Key idea:** A model is just a function, `y ≈ f(X)`. Training means searching for the version of `f` that makes the smallest mistakes on examples whose answers you already know, hoping it will also be right on examples it has never seen.

### Kinds of machine learning problems

Chapter 36 introduced the types of learning. In this chapter we work with the first two.

| Type | You have | You want | Examples |
|---|---|---|---|
| **Supervised: regression** | Features and a **number** label | Predict a number | Pillpoint daily sales, delivery time, house price |
| **Supervised: classification** | Features and a **category** label | Predict a category | Scam or safe, donor responds or not, which disease |
| **Unsupervised: clustering** | Features only | Find natural groups | Group pharmacies by sales pattern |
| **Unsupervised: dimensionality reduction** | Many features | Fewer features that keep the information | Compress 50 columns into 2 to plot them |
| **Reinforcement learning** | An environment and rewards | A strategy (policy) | Game playing, robot control |

> **Difference:** **Regression vs classification.** Both are supervised learning. **Regression** predicts a **continuous number** ("62 units will be sold"). **Classification** predicts a **class** from a fixed set ("scam" or "safe"). Confusingly, *logistic regression* is a **classification** algorithm: it predicts the probability of a class. Ask yourself, "is the answer a quantity or a choice?"

> **Difference:** **Binary vs multi-class vs multi-label classification.** **Binary**: two classes (scam / safe). **Multi-class**: one of several classes (scam type: lottery, bank, job offer, delivery). **Multi-label**: several labels can be true at once (a message can be *urgent* and *contains a link* and *asks for an OTP*). scikit-learn handles binary and multi-class with the same classifiers; multi-label needs special wrappers.

### When you should not use machine learning

ML has real costs: you need data, you need to maintain the model, and it will sometimes be wrong. Use plain code when:

- The rule is simple and stable. "Donors must wait 90 days between donations" is a rule, not a prediction. Write `if (daysSince < 90)`.
- Mistakes are unacceptable and the rule is known. Do not "learn" tax calculations.
- You have no data, or no labels, and cannot get them.
- A database query answers the question. "Which pharmacies stock Panadol within 5 km?" is a query, not ML.

> **Tip:** Before building a model, write the simplest possible **baseline**: a rule of thumb or "always predict the most common answer". If a model cannot beat the baseline clearly, it is not worth deploying. Every serious ML team does this.

> **In one line:** Machine learning finds the rules from examples, giving you a model, a function that turns features into a prediction.

## 37.2 The machine learning workflow

A real ML project is mostly *not* about choosing an algorithm. It is about asking the right question, getting good data and measuring honestly. Here is the full workflow you will follow in every project.

```text
 1. Define the problem    What decision will the prediction support?
          │               Regression or classification? What is success?
          ▼
 2. Collect data          Database exports, logs, APIs, labelling
          │
          ▼
 3. Clean data            Missing values, duplicates, wrong types, typos
          │
          ▼
 4. Explore (EDA)         Distributions, relationships, class balance
          │
          ▼
 5. Split data            Train / validation / test, BEFORE fitting anything
          │
          ▼
 6. Engineer features     Encode categories, scale numbers, text → numbers
          │
          ▼
 7. Train models          Baseline first, then better algorithms
          │
          ▼
 8. Evaluate & tune       Right metric, cross-validation, hyperparameters
          │
          ▼
 9. Final test            Touch the test set ONCE
          │
          ▼
10. Deploy                Save the model, serve it behind an API
          │
          ▼
11. Monitor & retrain     Watch accuracy and data drift; repeat from 2
```

The arrows look one-way, but in practice you loop constantly: exploration reveals a cleaning problem, evaluation reveals that you need a new feature, monitoring reveals that the data has changed.

> **The problem it solved:** In the 1990s, companies running "data mining" projects kept failing in the same ways: no clear business goal, poor data, models never deployed. A group of companies wrote **CRISP-DM** (Cross-Industry Standard Process for Data Mining), a six-phase process: business understanding, data understanding, data preparation, modelling, evaluation and deployment. The workflow above is a modern version of it. Today the deployment and monitoring parts have grown into their own discipline, **MLOps** (Chapter 43).

### Step 1 in detail: defining the problem

Write down four things before you write any code:

1. **The decision.** "BloodBridge will notify the 20 donors most likely to respond first, instead of everybody in 10 km."
2. **The label and when it is known.** "`responded = 1` if the donor accepted within 2 hours."
3. **The features available at prediction time.** Distance, days since donation, past response rate, hour of the request. *Not* "how long the donor took to respond", because you do not know that yet when you send the request.
4. **The success metric.** "Of the 20 donors we notify first, at least 6 respond on average," and "the model is better than sorting by distance alone."

> **Real-world example:** For **ScamShield AI**, the decision is "show a red warning on a message". The label is "scam" or "safe", set by a human reviewer. The features come from the message text only, because that is all the app has when a user pastes a message. The metric must care more about missed scams than false alarms, but not so much that every message turns red and users stop trusting the app. Section 37.11 turns this into numbers.

### Where each step lives in your stack

```text
┌────────────────┐   export CSV / SQL   ┌──────────────────────────────┐
│ PostgreSQL     │ ───────────────────▶ │ Notebook / Python scripts    │
│ (NestJS app DB)│                      │ pandas, scikit-learn         │
└────────────────┘                      │ explore → train → evaluate   │
                                        └──────────────┬───────────────┘
                                                       │ model.joblib
                                                       ▼
┌────────────────┐   HTTP JSON          ┌──────────────────────────────┐
│ NestJS API or  │ ───────────────────▶ │ FastAPI model service        │
│ Flutter app    │ ◀─────────────────── │ loads model, POST /predict   │
└────────────────┘   {"scam": 0.93}     └──────────────────────────────┘
```

Training happens offline, on your laptop or in Google Colab. The trained model is saved as a file and loaded by a small FastAPI service (Chapter 26, Python and FastAPI). Your NestJS backend or Flutter app calls that service like any other API.

> **In one line:** An ML project is a loop of define, collect, clean, explore, split, build features, train, evaluate, deploy and monitor; the algorithm is one small step in the middle.

## 37.3 Setting up an ML project

### Installing the tools

The Python environment from Chapter 36 is enough. If you are starting fresh, use **uv** (a fast Python package and project manager) or a plain virtual environment.

```bash
# Option A: uv (recommended)
uv init scamshield-ml && cd scamshield-ml
uv add numpy pandas scikit-learn matplotlib joblib jupyterlab
uv add xgboost                      # optional: gradient boosting library
uv run jupyter lab                  # opens notebooks in the browser

# Option B: venv + pip
mkdir scamshield-ml && cd scamshield-ml
python3 -m venv .venv && source .venv/bin/activate
pip install numpy pandas scikit-learn matplotlib joblib jupyterlab xgboost
pip freeze > requirements.txt
```

| Library | What it does in this chapter |
|---|---|
| **NumPy** | Fast arrays and maths; everything else is built on it |
| **pandas** | Tables (`DataFrame`): load CSVs, clean, group, join |
| **scikit-learn** (`sklearn`) | Almost every classic ML algorithm, metrics, splitting, pipelines |
| **Matplotlib** | Charts for exploration |
| **joblib** | Saving and loading trained models efficiently |
| **XGBoost** | A fast, accurate gradient boosting library for tables |
| **JupyterLab** | Notebooks: run code cell by cell and see results inline |

> **The problem it solved:** Before scikit-learn, every algorithm came from a different research package with a different interface, so trying three algorithms meant learning three libraries. **scikit-learn** started in 2007 as a Google Summer of Code project by David Cournapeau, and a team at INRIA in France turned it into a full library first released publicly in 2010. Its big idea is one consistent interface: every model has `fit()` and `predict()`, every transformer has `fit()` and `transform()`. You can swap a decision tree for a random forest by changing one line. **pandas** was created by Wes McKinney in 2008 while working at a financial firm, because Python lacked a good tool for labelled tables like spreadsheets or SQL results.

### Project structure

Notebooks are excellent for exploring, but bad for code that must run again tomorrow. Professionals explore in notebooks and move stable code into `.py` files.

```text
scamshield-ml/
├── pyproject.toml            # dependencies (uv) or requirements.txt (pip)
├── .gitignore                # .venv/, data/raw/, models/*.joblib, .ipynb_checkpoints
├── data/
│   ├── raw/                  # original exports, never edited by hand
│   └── processed/            # cleaned data written by scripts
├── notebooks/
│   ├── 01-eda.ipynb          # exploration and charts
│   └── 02-experiments.ipynb  # trying models
├── scripts/
│   └── make_data.py          # creates the practice datasets
├── src/
│   ├── clean.py              # cleaning functions (reusable, testable)
│   ├── train.py              # trains and saves the final model
│   └── evaluate.py           # prints metrics on the test set
├── models/
│   └── scam_clf.joblib       # saved model (often stored outside Git)
├── api/
│   └── main.py               # FastAPI service that loads the model
└── tests/
    └── test_api.py           # pytest checks for the service
```

> **Common mistake:** Committing large datasets and model files into Git. A 300 MB CSV makes every clone slow, and personal data in Git history is very hard to remove. Put `data/raw/` and `models/*.joblib` in `.gitignore`. Store them in cloud storage (S3, Google Drive) or a data versioning tool such as DVC, and keep only the scripts that create them in Git.

> **Warning:** Real datasets from NOX, BloodBridge or ScamShield contain **personal data**: locations, phone numbers, blood groups, private messages. Remove or hash identifiers (names, phone numbers, device IDs) before exporting data for training, keep the files encrypted and off shared drives, and never paste them into public notebooks or AI chat tools.

### The practice datasets

So that every example in this chapter runs on your machine, this script creates two realistic datasets with known patterns hidden inside them. Real data would come from a database export instead (section 37.4).

```python
# scripts/make_data.py: create the two practice datasets used in this chapter
from pathlib import Path

import numpy as np
import pandas as pd

rng = np.random.default_rng(42)          # fixed seed: same data on every run
Path("data/raw").mkdir(parents=True, exist_ok=True)

# ---------- 1. Pillpoint: daily sales of a cold-and-flu medicine ----------
n = 1500
areas = np.array(["Gulberg", "DHA", "Saddar", "Model Town"])
area_effect = {"Gulberg": 10, "DHA": 25, "Saddar": -5, "Model Town": 0}

date = pd.Timestamp("2024-01-01") + pd.to_timedelta(rng.integers(0, 730, n), unit="D")
area = rng.choice(areas, n)
temp = np.round(rng.normal(24, 9, n), 1)              # temperature in °C
price = np.round(rng.uniform(80, 160, n), 0)          # price in rupees
holiday = rng.random(n) < 0.05
weekend = date.day_of_week >= 5
units = (
    150 - 2.2 * temp - 0.4 * price                    # colder and cheaper: more sales
    + np.vectorize(area_effect.get)(area)
    + 12 * weekend - 20 * holiday
    + rng.normal(0, 8, n)                             # random noise
)
sales = pd.DataFrame({
    "date": date.strftime("%Y-%m-%d"),
    "area": area,
    "temperature_c": temp,
    "price_pkr": price,
    "is_holiday": holiday.astype(int),
    "units_sold": np.clip(np.round(units), 0, None).astype(int),
})
# make it messy, like real data
sales.loc[rng.choice(n, 40, replace=False), "temperature_c"] = np.nan
sales.loc[rng.choice(n, 30, replace=False), "area"] = " gulberg "
sales = pd.concat([sales, sales.sample(15, random_state=1)])   # duplicate rows
sales.to_csv("data/raw/pillpoint_sales.csv", index=False)

# ---------- 2. BloodBridge: did the donor respond to a request? ----------
m = 5000
distance = np.round(rng.uniform(0.2, 10, m), 2)            # km (10 km radius)
days_since = rng.integers(90, 720, m)                      # 90-day cooldown
past_rate = np.round(rng.beta(2, 5, m), 2)                 # 0..1
hour = rng.integers(0, 24, m)
group = rng.choice(["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"], m)
night = (hour < 7) | (hour >= 23)
logit = -1.2 - 0.30 * distance + 4.0 * past_rate - 0.002 * days_since - 1.0 * night
prob = 1 / (1 + np.exp(-logit))                            # sigmoid, Chapter 36
responded = (rng.random(m) < prob).astype(int)
donors = pd.DataFrame({
    "distance_km": distance,
    "days_since_donation": days_since,
    "past_response_rate": past_rate,
    "request_hour": hour,
    "blood_group": group,
    "responded": responded,
})
donors.to_csv("data/raw/bloodbridge_responses.csv", index=False)
print(sales.shape, donors.shape, round(donors["responded"].mean(), 3))
```

```bash
python scripts/make_data.py
# (1515, 6) (5000, 6) 0.104
```

Only about 10% of donors respond. Keep that number in mind: it will matter a lot when we choose metrics.

> **Tip:** Always set a **random seed** (`random_state=42`, `np.random.default_rng(42)`). ML is full of randomness: shuffling, splitting, initialising trees. With a fixed seed, you and anyone reviewing your work get exactly the same numbers, so a change in score means a change in your code, not luck.

> **In one line:** Use a virtual environment, keep raw data read-only and out of Git, explore in notebooks and move stable code into scripts.

> **Looking ahead:** pandas is still the default table library, but newer tools such as **Polars** and **DuckDB** have grown fast because they run many operations in parallel and handle files larger than memory. pandas itself can now store columns in the Apache Arrow format, which these tools share. Expect more projects to mix them: DuckDB or Polars for heavy loading and joining, pandas and scikit-learn for modelling. Expect Arrow to become the common way tables move between libraries without copying. What to learn now: master pandas first, because scikit-learn and most tutorials use it, then learn enough SQL and Polars to recognise when a dataset has outgrown pandas.

## 37.4 Collecting and cleaning data with pandas

Data scientists often say that 80% of the work is getting and cleaning data. That is an exaggeration only on good days. A model can never be better than the data it learns from, which is summed up in the oldest saying in computing: **garbage in, garbage out**.

### Where training data comes from

| Source | How you get it | Example |
|---|---|---|
| Your own database | SQL export, Prisma script, `COPY ... TO` | BloodBridge requests and responses |
| Application logs | Log files, analytics events | NOX alert events, app usage |
| Public datasets | Kaggle, UCI Machine Learning Repository, Hugging Face Datasets | The SMS Spam Collection |
| APIs | Weather, maps, government open data | Daily temperature for Pillpoint |
| Manual labelling | People tag examples, often with a labelling tool | ScamShield reviewers marking messages |
| User feedback | "Was this correct?" buttons | ScamShield "Report as wrong" |

Exporting from PostgreSQL is usually one query. The `\copy` command in `psql` (Chapter 28, SQL in Depth) writes a CSV to your machine:

```bash
psql "$DATABASE_URL" -c "\copy (
  SELECT r.distance_km, d.days_since_donation, d.past_response_rate,
         EXTRACT(HOUR FROM r.created_at) AS request_hour, d.blood_group,
         (n.accepted_at IS NOT NULL
          AND n.accepted_at < n.sent_at + INTERVAL '2 hours')::int AS responded
  FROM notifications n
  JOIN requests r ON r.id = n.request_id
  JOIN donors d   ON d.id = n.donor_id
) TO 'data/raw/bloodbridge_responses.csv' WITH CSV HEADER"
```

> **Note:** The table and column names in that query are an example; adapt them to your Prisma schema. The important part is the label: it is computed from what happened *after* the notification was sent, while every feature is something known *before* it was sent. Section 37.7 explains why this matters so much.

### Loading and inspecting a DataFrame

A **DataFrame** is pandas' table: named columns, each with a data type, and a row **index**. A single column is a **Series**.

```python
import pandas as pd

df = pd.read_csv("data/raw/pillpoint_sales.csv")

df.shape            # (1515, 6): rows, columns
df.head()           # first 5 rows (df.tail() for the last 5)
df.info()           # column names, types and non-null counts
df.describe()       # count, mean, std, min, quartiles, max of number columns
df.isna().sum()     # missing values per column
df.duplicated().sum()          # number of fully duplicated rows
df["area"].value_counts()      # how often each category appears
```

The output of `df.info()` and `value_counts()` on the raw data already tells a story:

```text
 #   Column         Non-Null Count  Dtype
---  ------         --------------  -----
 0   date           1515 non-null   str
 1   area           1515 non-null   str
 2   temperature_c  1475 non-null   float64     ← 40 missing values
 3   price_pkr      1515 non-null   float64
 4   is_holiday     1515 non-null   int64
 5   units_sold     1515 non-null   int64

area
Gulberg       383
DHA           380
Model Town    370
Saddar        352
 gulberg       30        ← same area, different spelling
```

Three problems: `date` is text instead of a date, `temperature_c` has gaps and `area` has an inconsistent spelling. `duplicated().sum()` also reports 15 duplicate rows.

### Selecting and filtering

You will use these operations constantly, so here they are in one place.

```python
df["units_sold"]                         # one column → Series
df[["area", "units_sold"]]               # several columns → DataFrame
df[df["units_sold"] > 120]               # rows where the condition is True
df[(df["area"] == "DHA") & (df["temperature_c"] < 10)]   # & = and, | = or
df.query("area == 'DHA' and temperature_c < 10")         # the same, as a string
df.loc[df["units_sold"] > 120, ["date", "area"]]         # loc: rows AND columns by label
df.iloc[0:5, 0:3]                                        # iloc: by position
df.sort_values("units_sold", ascending=False).head(3)    # top 3 sales days
df.groupby("area")["units_sold"].mean()                  # average per area
```

> **Common mistake:** Writing `df[df["a"] > 1 and df["b"] < 5]`. Python's `and`/`or` do not work element by element on Series and raise `ValueError: The truth value of a Series is ambiguous`. Use `&`, `|` and `~` (not), and wrap each condition in parentheses because `&` binds more tightly than `>`.

### Cleaning, step by step

Each cleaning decision should be written as code, never done by hand in a spreadsheet, so it can be repeated on next month's export.

```python
# src/clean.py
import pandas as pd

# One explicit mapping is safer than clever string tricks
AREA_NAMES = {"gulberg": "Gulberg", "dha": "DHA", "saddar": "Saddar", "model town": "Model Town"}


def clean_sales(df: pd.DataFrame) -> pd.DataFrame:
    df = df.drop_duplicates().copy()                    # 1. remove exact duplicates
    df["area"] = (
        df["area"].str.strip().str.lower()              # 2. " gulberg " → "gulberg"
        .map(AREA_NAMES)                                #    → "Gulberg"; unknown → NaN
    )
    df["date"] = pd.to_datetime(df["date"], errors="coerce")   # 3. text → datetime; bad → NaT
    df = df.dropna(subset=["date", "area", "units_sold"])      # 4. rows we cannot use
    df = df[df["price_pkr"].between(1, 10_000)]                # 5. impossible values
    return df.reset_index(drop=True)                           # 6. tidy 0..n-1 index
```

```python
from pathlib import Path
from src.clean import clean_sales

sales = clean_sales(pd.read_csv("data/raw/pillpoint_sales.csv"))
Path("data/processed").mkdir(parents=True, exist_ok=True)
sales.to_csv("data/processed/pillpoint_sales.csv", index=False)
print(sales.shape)                     # (1500, 6)
print(sales["area"].value_counts())    # four clean areas
```

> **Common mistake:** Fixing capitalisation with `.str.title()`. It turns `"dha"` into `"Dha"`, not `"DHA"`, which silently creates a fifth area. An explicit mapping dictionary makes every allowed value visible, and anything unexpected becomes `NaN`, which you will notice.

Notice that we did **not** fill the missing temperatures here. Filling a value with the column's mean or median uses information from the whole dataset, including rows that will later become the test set. That is a small form of data leakage. The professional approach is to fill missing values *inside* the model pipeline, fitted on training data only (section 37.16).

### Handling missing values

| Strategy | Code | When to use |
|---|---|---|
| Drop rows | `df.dropna(subset=["col"])` | Few rows affected, or the label itself is missing |
| Drop the column | `df.drop(columns=["col"])` | Mostly empty and not important |
| Fill with median / mean | `SimpleImputer(strategy="median")` | Numbers, randomly missing; median resists outliers |
| Fill with most frequent / "unknown" | `SimpleImputer(strategy="most_frequent")` | Categories |
| Add a "was missing" flag | `SimpleImputer(add_indicator=True)` | When missingness itself carries meaning |
| Model-based filling | `KNNImputer`, `IterativeImputer` | Many related columns; more complex |

> **Tip:** Ask *why* a value is missing before choosing a strategy. If NOX devices stop sending battery level when they are about to die, "battery is missing" is a strong signal, and filling it with the average battery level destroys that signal. A missing-value indicator keeps it.

### Outliers

An **outlier** is a value far from the rest. Some are errors (a price of 1,200,000 rupees because someone typed extra zeros); some are real (Eid sales). Look before you delete.

```python
q1, q3 = sales["units_sold"].quantile([0.25, 0.75])
iqr = q3 - q1                                   # interquartile range
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr      # the classic box-plot fences
outliers = sales[(sales["units_sold"] < low) | (sales["units_sold"] > high)]
print(len(outliers), "possible outliers")
```

> **Difference:** **Error vs genuine extreme.** An **error** is impossible (negative age, a GPS point in the ocean for a NOX device that was on the road) and should be fixed or removed. A **genuine extreme** is rare but real (a flu outbreak week) and usually should stay, because the model must handle such days in production too. Removing real extremes makes your offline scores look better and your production model worse.

> **In one line:** Clean data with repeatable code: remove duplicates, fix types and spellings, decide deliberately about missing values and outliers, and save the result separately from the raw file.

> **From the past:** In 2018 the news agency **Reuters** reported that **Amazon** had dropped an experimental machine learning tool for ranking job applicants. The model had been trained on résumés sent to the company over about ten years, and most of those had come from men. It learned to mark down résumés that contained the word "women's", as in "women's chess club captain". Engineers tried to remove the effect, but they could not be sure the model would not find other indirect signals, and the project was abandoned. The lesson for you: a model copies the patterns in its training data, including the unfair ones. Ask where your data came from and who is missing from it before you train anything.

## 37.5 Exploratory data analysis

**Exploratory data analysis** (EDA) means looking at the data with summaries and charts before modelling. You are checking three things: is the data sensible, which features seem related to the label, and is there anything strange (imbalance, leakage, drift) that will trip you up later.

### Summary statistics

```python
sales = pd.read_csv("data/processed/pillpoint_sales.csv", parse_dates=["date"])

sales.describe().round(1)                                      # numbers at a glance
sales.groupby("area")["units_sold"].agg(["mean", "count"]).round(1)
sales[["temperature_c", "price_pkr", "units_sold"]].corr().round(2)
```

```text
            mean  count
area
DHA         78.2    374
Gulberg     63.5    408
Model Town  53.8    370
Saddar      46.6    348

               temperature_c  price_pkr  units_sold
temperature_c           1.00      -0.00       -0.72
price_pkr              -0.00       1.00       -0.34
units_sold             -0.72      -0.34        1.00
```

The **correlation** (a number from -1 to +1, Chapter 36) between temperature and sales is -0.72: colder days, more flu medicine. Price has a weaker negative effect. DHA sells the most. These are exactly the patterns hidden in the data generator, which is reassuring: EDA found them.

> **Common mistake:** Reading correlation as cause. Ice cream sales and drowning both rise in summer; ice cream does not cause drowning. Correlation also only measures **straight-line** relationships: a feature can have a correlation near 0 and still be very useful to a tree model if its effect is curved or only appears in combination with another feature.

### Charts that answer questions

Every chart should answer a question. These four cover most needs.

```python
import matplotlib.pyplot as plt

fig, axes = plt.subplots(2, 2, figsize=(10, 7))

# 1. What does the label look like?  (histogram)
sales["units_sold"].hist(bins=30, ax=axes[0, 0])
axes[0, 0].set_title("Distribution of daily units sold")

# 2. How does a number feature relate to the label?  (scatter)
axes[0, 1].scatter(sales["temperature_c"], sales["units_sold"], s=6, alpha=0.5)
axes[0, 1].set_xlabel("temperature (°C)")
axes[0, 1].set_ylabel("units sold")

# 3. How does a category relate to the label?  (box plot)
sales.boxplot(column="units_sold", by="area", ax=axes[1, 0])

# 4. Does it change over time?  (line of monthly means)
sales.set_index("date")["units_sold"].resample("MS").mean().plot(ax=axes[1, 1])
axes[1, 1].set_title("Monthly average")

plt.tight_layout()
plt.savefig("eda.png", dpi=120)        # or just display it in a notebook
```

For classification, the first question is always the **class balance**, and the second is how the positive rate changes with each feature:

```python
donors = pd.read_csv("data/raw/bloodbridge_responses.csv")

donors["responded"].value_counts(normalize=True).round(3)
# 0    0.896
# 1    0.104     ← only about 1 in 10 donors respond: an imbalanced problem

bins = pd.cut(donors["distance_km"], [0, 2, 4, 6, 8, 10])
donors.groupby(bins, observed=True)["responded"].mean().round(3)
```

```text
distance_km
(0, 2]     0.209      donors within 2 km respond about 21% of the time
(2, 4]     0.151
(4, 6]     0.087
(6, 8]     0.052
(8, 10]    0.031      donors 8-10 km away respond about 3% of the time
```

> **Real-world example:** That table alone is a useful product insight for **BloodBridge**: notifying everyone in 10 km at once wastes most notifications on far donors who rarely come. Even before any model exists, EDA suggests a simple improvement: notify the nearest donors first and widen the radius only if nobody accepts.

### An EDA checklist

- How many rows and columns? Is that what you expected from the source?
- What type is each column, and is it the right type?
- How many values are missing, per column and per row?
- What does the label's distribution look like? Is it balanced?
- Which features look related to the label? Any that look *too* related (suspiciously perfect)?
- Are there duplicates, impossible values or inconsistent categories?
- Does the data change over time? Is the most recent data different?

> **Warning:** A feature that predicts the label almost perfectly is usually not a miracle; it is a leak. If a ScamShield column `reviewed_by` is only filled in for messages a human flagged as scams, a model will learn "has reviewer → scam" and be useless on new messages. Investigate any feature that looks too good to be true.

> **In one line:** EDA is looking before you leap: summaries and charts that confirm the data is sane and show which features matter.

> **From the past:** In 1973 the British statistician **Francis Anscombe** published a short paper with four small datasets, now called **Anscombe's quartet**. All four have almost the same mean, variance and correlation, and the same best-fit straight line. When you plot them, they look completely different: one is a clean line, one is a curve, one is a line with a single outlier, and one is a vertical stack of points with one far-away point. Anscombe's point was that statisticians of the time trusted summary numbers too much and plotted too little. The lesson for you: `df.describe()` is a start, not an answer. Always draw the data before you trust a summary or fit a model.

## 37.6 Features and feature engineering

Most algorithms only understand **numbers** arranged in a table. **Feature engineering** is the work of turning raw data (dates, words, categories, coordinates) into useful numeric columns. On table-shaped data, good features usually improve a model more than switching to a fancier algorithm.

> **Analogy:** Back to our student. Handing her a pile of unsorted past papers is raw data. Handing her a summary sheet ("questions on this topic always ask for a diagram", "this formula appears every year") is feature engineering. The same student learns much faster from the second.

### Kinds of features

| Kind | Examples | Typical treatment |
|---|---|---|
| **Numeric, continuous** | Temperature, price, distance | Scale (for some models), fill missing |
| **Numeric, count** | Number of past donations | Often fine as is; `log1p` if very skewed |
| **Categorical, nominal** (no order) | Area, blood group, phone brand | One-hot encoding |
| **Categorical, ordinal** (has order) | Low / medium / high risk | Ordinal encoding (0, 1, 2) |
| **Boolean** | `is_holiday`, has a link | 0 / 1 |
| **Date and time** | `created_at` | Extract hour, day of week, month, "is weekend" |
| **Text** | SMS body, review | Bag of words, TF-IDF, or embeddings (Chapter 41) |
| **Location** | Latitude and longitude | Distance to a point, area, geohash cell |

### Encoding categories

A model cannot multiply "DHA" by a weight. **One-hot encoding** creates one 0/1 column per category.

```text
area           area_DHA  area_Gulberg  area_Model Town  area_Saddar
Saddar    →        0          0               0              1
DHA       →        1          0               0              0
Gulberg   →        0          1               0              0
```

```python
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder

enc = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
X_area = enc.fit_transform(sales[["area"]])     # note the double brackets: a 2-D table
print(enc.get_feature_names_out())
# ['area_DHA' 'area_Gulberg' 'area_Model Town' 'area_Saddar']

# For ordered categories, give the order explicitly
risk = pd.DataFrame({"risk": ["low", "high", "medium"]})
OrdinalEncoder(categories=[["low", "medium", "high"]]).fit_transform(risk)
# [[0.], [2.], [1.]]
```

`handle_unknown="ignore"` means that if a new area appears in production (say, "Johar Town"), the encoder outputs all zeros instead of crashing.

> **Difference:** **One-hot vs ordinal (label) encoding.** **One-hot** makes one column per category and implies no order; use it for nominal categories such as blood group. **Ordinal** encoding maps categories to 0, 1, 2 and so tells the model that 2 > 1 > 0; use it only when that order is real (low < medium < high). Ordinal-encoding blood groups would tell a linear model that "AB-" is somehow "more" than "O+", which is nonsense. Tree models are less sensitive to this, which is why ordinal encoding is sometimes used with them for speed.

> **Difference:** **`pd.get_dummies` vs `OneHotEncoder`.** `pd.get_dummies(df["area"])` is quick for exploration, but it creates columns from whatever categories are in *that* DataFrame. If tomorrow's data lacks "Saddar", you get a different number of columns and the model breaks. `OneHotEncoder` **remembers** the categories it saw during `fit` and always produces the same columns, so use it for anything that will be trained and deployed.

### Scaling numbers

Distance is 0 to 10, days since donation is 90 to 720. Algorithms that use distances between points (k-NN, k-means, SVM) or gradient descent with regularisation (linear and logistic regression) are affected by these different ranges: the bigger column dominates. **Scaling** puts columns on a comparable range.

```python
from sklearn.preprocessing import StandardScaler, MinMaxScaler

scaler = StandardScaler()                 # z = (x - mean) / std  → mean 0, std 1
X_scaled = scaler.fit_transform(sales[["temperature_c", "price_pkr"]].dropna())
print(scaler.mean_.round(2), scaler.scale_.round(2))   # [ 23.57 119.47] [ 9.12 23.08]

MinMaxScaler().fit_transform(sales[["price_pkr"]])   # (x - min) / (max - min) → 0..1
```

| Model family | Needs scaling? |
|---|---|
| Linear / logistic regression (with regularisation) | Yes |
| k-NN, k-means, SVM, PCA | Yes, strongly |
| Neural networks | Yes |
| Decision trees, random forests, gradient boosting | No: trees split on thresholds, so scale does not matter |
| Naive Bayes (multinomial, on counts) | No |

> **Difference:** **Standardisation vs normalisation.** **Standardisation** (`StandardScaler`) subtracts the mean and divides by the standard deviation, giving mean 0 and standard deviation 1; it is the default choice. **Min-max normalisation** (`MinMaxScaler`) squeezes values into 0 to 1; one extreme outlier squashes all the other values together. (Confusingly, "normalisation" is also used for scaling each *row* to length 1, which `Normalizer` does and TF-IDF does by default.)

### Dates and times

A raw timestamp is useless to most models, but the patterns inside it are valuable.

```python
import numpy as np

sales["day_of_week"] = sales["date"].dt.day_of_week          # Monday = 0 ... Sunday = 6
sales["is_weekend"] = (sales["day_of_week"] >= 5).astype(int)
sales["month"] = sales["date"].dt.month

# Cyclical encoding: December (12) should be close to January (1), not far away
sales["month_sin"] = np.sin(2 * np.pi * sales["month"] / 12)
sales["month_cos"] = np.cos(2 * np.pi * sales["month"] / 12)
```

> **Tip:** Hours, weekdays and months are **cyclical**: 23:00 is one hour from 00:00. Encoding the hour as `sin(2π·hour/24)` and `cos(2π·hour/24)` places the 24 hours on a circle so a linear model sees them as neighbours. Tree models usually cope with the plain number.

### Text: from words to numbers

Text needs the most transformation. The classic approach is the **bag of words**: build a vocabulary of every word in the training messages and represent each message as counts of those words, ignoring order.

```python
from sklearn.feature_extraction.text import CountVectorizer

msgs = [
    "Your account is blocked send OTP now",
    "Ammi call me when free",
    "You won 50000 send fee now",
]
cv = CountVectorizer()                 # lowercases and splits into words by default
X = cv.fit_transform(msgs)             # a SPARSE matrix: 3 rows × 16 columns
print(cv.get_feature_names_out())
print(X.toarray())
```

```text
vocabulary:
 50000 account ammi blocked call fee free is me now otp send when won you your

message 1:  0  1  0  1  0  0  0  1  0  1  1  1  0  0  0  1
message 2:  0  0  1  0  1  0  1  0  1  0  0  0  1  0  0  0
message 3:  1  0  0  0  0  1  0  0  0  1  0  1  0  1  1  0
```

With 10,000 messages the vocabulary might have 30,000 words, but each message uses perhaps 20 of them, so almost every cell is 0. scikit-learn stores this as a **sparse matrix**, which keeps only the non-zero cells and saves huge amounts of memory.

**TF-IDF** (term frequency × inverse document frequency) improves on raw counts. A word gets a high score in a message if it appears often in *that* message (term frequency) but rarely across *all* messages (inverse document frequency). Words such as "the", "is" and "you" appear everywhere and get low weights; distinctive words such as "OTP", "blocked" and "won" get high weights.

```text
tf-idf(word, message) = tf(word, message) × idf(word)

idf(word) = log( (1 + N) / (1 + df(word)) ) + 1     ← scikit-learn's smoothed form

N        = number of messages
df(word) = number of messages that contain the word
```

```python
from sklearn.feature_extraction.text import TfidfVectorizer

tfidf = TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=2)
# ngram_range=(1, 2): use single words AND pairs ("send otp", "account blocked")
# min_df=2: ignore words seen in fewer than 2 training messages (typos, names)
```

> **The problem it solved:** Early search engines and library catalogues needed to rank documents for a query. Counting matching words favoured long documents and common words. In 1972, the British computer scientist Karen Spärck Jones published the idea of **inverse document frequency**: a word that appears in few documents tells you more than one that appears in all of them. Combined with term frequency, TF-IDF became the standard text representation for search and classification for decades, and it still powers the keyword half of hybrid search in RAG systems (Chapter 41).

> **Difference:** **Bag of words / TF-IDF vs embeddings.** TF-IDF represents text by **which words appear**, so "send your OTP" and "share the verification code" look completely different. **Embeddings** (Chapter 41) represent **meaning** as a dense vector, so those two phrases end up close together. TF-IDF is fast, cheap, explainable and works offline; embeddings capture synonyms and paraphrases but cost more. A strong baseline is TF-IDF; you move to embeddings or an LLM when the baseline's mistakes are about meaning.

### Creating new features from domain knowledge

The most valuable features often come from understanding the problem, not from the library.

| Project | Raw data | Engineered feature |
|---|---|---|
| BloodBridge | Last donation date, request date | `days_since_donation`, `is_eligible` (≥ 90 days) |
| BloodBridge | Donor history | `past_response_rate` = accepted / notified |
| NOX | GPS points with timestamps | Speed, distance in last hour, minutes since last ping |
| Pillpoint | Daily sales | Sales same weekday last week ("lag" feature), 7-day average |
| ScamShield | Message text | Contains a URL, contains a phone number, share of capital letters, mentions "OTP" |

```python
import re

URL_RE = re.compile(r"https?://|www\.", re.IGNORECASE)
PHONE_RE = re.compile(r"(\+92|0)3\d{2}[- ]?\d{7}")         # Pakistani mobile numbers


def message_features(text: str) -> dict:
    letters = [c for c in text if c.isalpha()]
    return {
        "has_url": int(bool(URL_RE.search(text))),
        "has_phone": int(bool(PHONE_RE.search(text))),
        "caps_ratio": sum(c.isupper() for c in letters) / max(len(letters), 1),
        "length": len(text),
        "mentions_otp": int("otp" in text.lower()),
    }


print(message_features("URGENT! Your account is BLOCKED. Visit www.hbl-verify.co now"))
# {'has_url': 1, 'has_phone': 0, 'caps_ratio': 0.3125, 'length': 60, 'mentions_otp': 0}
```

> **In one line:** Feature engineering turns raw data into informative numbers: one-hot encode categories, scale numbers for distance-based models, extract parts of dates, and turn text into TF-IDF vectors.

> **Looking ahead:** For text, more teams now turn each message into an **embedding** from a pre-trained model (Chapter 38) instead of, or next to, a TF-IDF vector. Embeddings capture meaning, so "account band ho jayega" and "your account will be blocked" land close together even with no shared words. Expect embeddings to become the default text feature for many classifiers, with TF-IDF kept as a cheap, explainable baseline. Expect hand-made domain features, like the URL and OTP flags above, to stay useful, because they encode knowledge no general model has. What to learn now: build the TF-IDF version first, measure it, and only then check whether embeddings beat it on your own validation set.

## 37.7 Train, validation and test sets, and data leakage

### Why we split

The goal of a model is to be right on data it has **never seen**. If you judge it on the same data it trained on, you measure memory, not skill. So before you fit anything, you hide part of the data.

```text
 all labelled data (100%)
 ┌──────────────────────────────────────────────────────────┐
 │                                                          │
 └──────────────────────────────────────────────────────────┘
                     │ split once, at the very start
        ┌────────────┼──────────────────────┐
        ▼            ▼                      ▼
 ┌──────────────┐ ┌──────────────┐ ┌────────────────┐
 │ TRAIN  ~70%  │ │ VALID  ~15%  │ │ TEST  ~15%     │
 │ fit models   │ │ compare and  │ │ final, honest  │
 │ (practice    │ │ tune models  │ │ score, used    │
 │  book)       │ │ (mock exam)  │ │ ONCE (exam)    │
 └──────────────┘ └──────────────┘ └────────────────┘
```

| Set | Used for | How often you look at it |
|---|---|---|
| **Training** | Fitting the model's parameters | Constantly |
| **Validation** (development) | Choosing between models, features and hyperparameters | Many times |
| **Test** (hold-out) | Estimating real-world performance of the final choice | Once, at the end |

> **Difference:** **Validation set vs test set.** Both are hidden from training, but they have different jobs. You use the **validation** set to make decisions, and every decision leaks a little information about it into your choices, so after 50 experiments your validation score is optimistic. The **test** set is never used for decisions, so its score is an honest estimate. If you tune on the test set, you no longer have an honest estimate at all. With cross-validation (section 37.14), the validation role is played by rotating folds of the training data, and you only need a separate test set.

### Splitting with scikit-learn

```python
from sklearn.model_selection import train_test_split

donors = pd.read_csv("data/raw/bloodbridge_responses.csv")
X = donors.drop(columns=["responded"])          # features
y = donors["responded"]                         # label

# First split off the test set (15%) ...
X_temp, X_test, y_temp, y_test = train_test_split(
    X, y, test_size=0.15, stratify=y, random_state=42
)
# ... then split the rest into train and validation (15% of the total ≈ 0.176 of the rest)
X_train, X_val, y_train, y_val = train_test_split(
    X_temp, y_temp, test_size=0.176, stratify=y_temp, random_state=42
)
print(len(X_train), len(X_val), len(X_test))           # 3502 748 750
print(y_train.mean().round(3), y_val.mean().round(3), y_test.mean().round(3))
```

`stratify=y` keeps the same share of positives (about 10.4%) in every set. Without it, a random split of an imbalanced dataset might give the test set 7% positives and the training set 12%, and your scores would jump around.

### Time-based splits

When the data has a time order and the model will predict the future, a random split cheats: the model trains on next month and is tested on last month. Split by time instead.

```python
sales = sales.sort_values("date")
cutoff = pd.Timestamp("2025-07-01")
train = sales[sales["date"] < cutoff]          # learn from the past ...
test = sales[sales["date"] >= cutoff]          # ... predict the future
```

> **Real-world example:** **NOX** alerts and **Pillpoint** sales are time series. A model predicting "will this device go offline in the next hour?" must be tested on weeks *after* its training data, because in production it will always predict the future. scikit-learn's `TimeSeriesSplit` does the same for cross-validation.

### Grouped splits

If several rows belong to the same person or device, keep them together. Otherwise the model can recognise "this is donor 1832 again" instead of learning general patterns.

```python
from sklearn.model_selection import GroupShuffleSplit

splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
train_idx, test_idx = next(splitter.split(X, y, groups=donor_ids))   # donor_ids: one per row
```

### Data leakage: the silent killer

**Data leakage** happens when information that will not be available at prediction time sneaks into training. The model looks brilliant offline and fails in production. It is the most common reason ML projects disappoint.

| Leak type | Example | Fix |
|---|---|---|
| **Target leakage**: a feature is caused by the label | `minutes_to_accept` used to predict `responded`; it only exists if they responded | Only use features known *at prediction time* |
| **Train-test contamination**: preprocessing sees the test set | `StandardScaler().fit(X)` on all data before splitting; TF-IDF vocabulary built from all messages | Split first; fit preprocessing on train only, inside a `Pipeline` |
| **Duplicate leakage**: the same example in train and test | The same scam SMS forwarded 200 times, copies in both sets | Remove duplicates before splitting, or group-split by text |
| **Time leakage**: future data in training | Random split of time series; a "7-day average" that includes future days | Time-based splits; compute rolling features from past rows only |
| **Group leakage**: the same entity in both sets | Many rows per donor or device | `GroupShuffleSplit`, `GroupKFold` |

> **Common mistake:** Scaling or vectorising before splitting:

```python
# WRONG: the scaler learns the mean and std of the test rows too
X_scaled = StandardScaler().fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(X_scaled, y)

# RIGHT: split first, fit on train, only transform test
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)
scaler = StandardScaler().fit(X_train)
X_train_s = scaler.transform(X_train)
X_test_s = scaler.transform(X_test)      # uses the TRAIN mean and std
```

In this small example the damage is tiny. With TF-IDF, target encoding or feature selection it can be large, because those steps look at which words or values go with which labels. Pipelines (section 37.16) make the right way automatic.

> **Remember:** Split first. Fit everything (imputers, scalers, encoders, vectorisers, feature selection, the model) on the training data only. Ask of every feature: "Would I know this value at the exact moment I need the prediction?"

> **In one line:** Hide a test set before doing anything, tune on validation data, and make sure no information from the future or from the test rows leaks into training.

## 37.8 Regression: linear regression from scratch

**Linear regression** predicts a number as a weighted sum of the features plus a constant. It is the simplest useful model, and almost every idea in ML (a loss, gradients, weights, regularisation) appears in it in a form you can see with your own eyes.

> **The problem it solved:** Around 1800, astronomers needed to calculate the orbits of planets and comets from many slightly inaccurate observations. Adrien-Marie Legendre published the **method of least squares** in 1805, and Carl Friedrich Gauss developed it independently around the same time: choose the line that makes the sum of squared errors as small as possible. The word "regression" came later from Francis Galton, who noticed that children of very tall parents tended to be closer to average height, "regressing" towards the mean. Two centuries later, least squares is still the first model every data scientist tries.

### One feature: a straight line

With one feature, the model is the line from school maths:

```text
ŷ = w · x + b

ŷ  ("y-hat")  the prediction       x  the feature (temperature)
w             the weight (slope)   b  the bias (intercept)

units sold
   ▲
150│ •
   │   • •                  each • is one day of sales
100│  •  ●●•                the line is the model
   │      •●●• •
 50│        • ●●●•          the vertical gap between a •
   │            • ●●●•      and the line is that day's error
  0└──────────────────────▶ temperature (°C)
     0    10   20   30   40
```

For each example, the **error** (or **residual**) is `ŷ - y`. The **mean squared error** (MSE) averages the squared errors:

```text
MSE = (1/n) · Σ (ŷᵢ - yᵢ)²
```

Squaring makes every error positive and punishes big misses much more than small ones. Training means finding the `w` and `b` with the smallest MSE. For a single feature there is an exact formula:

```python
import numpy as np
import pandas as pd

sales = pd.read_csv("data/processed/pillpoint_sales.csv").dropna(subset=["temperature_c"])
x = sales["temperature_c"].to_numpy()
y = sales["units_sold"].to_numpy(dtype=float)

# Least-squares slope and intercept
w = np.sum((x - x.mean()) * (y - y.mean())) / np.sum((x - x.mean()) ** 2)
b = y.mean() - w * x.mean()
print(round(w, 3), round(b, 2))      # -2.146 111.6
```

The model learned "each extra degree means about 2.1 fewer units sold", and the hidden rule in our generator was 2.2. It found the pattern from examples alone.

### Many features: vectors and matrices

With `d` features, each example is a vector `x` and the weights are a vector `w`. The prediction is a **dot product** (Chapter 36), and for all examples at once it is a **matrix-vector product**:

```text
one example:    ŷ = w₁x₁ + w₂x₂ + ... + w_d·x_d + b  =  x · w + b
all examples:   ŷ = X @ w + b          X: (n × d)   w: (d)   ŷ: (n)
```

### Gradient descent from scratch

The exact formula becomes slow or impossible for big or complicated models, so ML usually uses **gradient descent** (Chapter 36): start with random or zero weights, compute how the loss changes when each weight changes (the **gradient**), take a small step downhill, repeat.

For MSE, the gradients are:

```text
error  = ŷ - y                       (a vector, one value per example)
∂MSE/∂w = (2/n) · Xᵀ @ error          (one value per weight)
∂MSE/∂b = (2/n) · Σ error
```

Here is a complete linear regression class, written with the same `fit` / `predict` interface that scikit-learn uses:

```python
import numpy as np


class LinearRegressionGD:
    """Linear regression trained with batch gradient descent."""

    def __init__(self, lr: float = 0.1, epochs: int = 500):
        self.lr = lr                    # learning rate: size of each downhill step
        self.epochs = epochs            # how many passes over the whole dataset

    def fit(self, X: np.ndarray, y: np.ndarray) -> "LinearRegressionGD":
        n, d = X.shape
        self.w = np.zeros(d)            # start with all weights at 0
        self.b = 0.0
        self.history = []               # loss after each epoch, to check learning
        for _ in range(self.epochs):
            y_hat = X @ self.w + self.b             # 1. forward: predictions
            error = y_hat - y                       # 2. how wrong, per example
            self.history.append(np.mean(error ** 2))
            dw = (2 / n) * (X.T @ error)            # 3. gradient for each weight
            db = (2 / n) * error.sum()
            self.w -= self.lr * dw                  # 4. step downhill
            self.b -= self.lr * db
        return self

    def predict(self, X: np.ndarray) -> np.ndarray:
        return X @ self.w + self.b
```

```python
X = sales[["temperature_c", "price_pkr", "is_holiday"]].to_numpy()

# Gradient descent needs features on similar scales, or one weight's steps
# are far too big while another's are far too small
mu, sigma = X.mean(axis=0), X.std(axis=0)
X_scaled = (X - mu) / sigma

model = LinearRegressionGD(lr=0.1, epochs=500).fit(X_scaled, y)
print(round(model.history[0], 1), "→", round(model.history[-1], 1))   # 4440.2 → 234.0
print((model.w / sigma).round(3))      # weights in original units: [ -2.163  -0.4  -17.783]
```

The loss fell from 4,440 to 234, and the learned weights (convert back to original units by dividing by `sigma`) are close to the hidden rule: -2.2 per degree, -0.4 per rupee, -20 on holidays.

> **Try it:** Change `lr` to `1.5` and print `model.history[:10]`. The loss grows instead of shrinking, because each step overshoots the bottom of the valley. Then try `lr=0.001`: it shrinks, but so slowly that 500 epochs is not enough. Plotting `history` is the first thing to check whenever a model trained with gradient descent "does not learn".

> **Difference:** **Closed-form solution vs gradient descent.** A **closed-form** solution (the normal equation, or `np.linalg.lstsq`) computes the best weights in one calculation; it is exact but its cost grows quickly with the number of features. **Gradient descent** reaches the answer approximately by many small steps; it scales to millions of rows and parameters and works for models with no closed form at all, which is why neural networks (Chapter 38) are trained this way. scikit-learn's `LinearRegression` uses a closed-form least-squares solver; `SGDRegressor` uses stochastic gradient descent.

### The same model with scikit-learn

Now the professional version. We add the weekend and area features, and let a `Pipeline` handle missing values and one-hot encoding (section 37.16 explains pipelines in depth; for now, read it as "do these steps in order").

```python
# src/train_sales.py
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

sales = pd.read_csv("data/processed/pillpoint_sales.csv", parse_dates=["date"])
sales["is_weekend"] = (sales["date"].dt.day_of_week >= 5).astype(int)

numeric = ["temperature_c", "price_pkr", "is_holiday", "is_weekend"]
categorical = ["area"]
X = sales[numeric + categorical]
y = sales["units_sold"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

preprocess = ColumnTransformer([
    ("num", SimpleImputer(strategy="median"), numeric),           # fill missing temps
    ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),  # area → 4 columns
])
model = Pipeline([("prep", preprocess), ("reg", LinearRegression())])
model.fit(X_train, y_train)

# Inspect what it learned: one weight per (transformed) feature
names = model.named_steps["prep"].get_feature_names_out()
for name, coef in zip(names, model.named_steps["reg"].coef_):
    print(f"{name:24s} {coef:7.2f}")
```

```text
num__temperature_c         -2.19
num__price_pkr             -0.41
num__is_holiday           -16.45
num__is_weekend            11.96
cat__area_DHA              17.78
cat__area_Gulberg           2.44
cat__area_Model Town       -7.95
cat__area_Saddar          -12.26
```

Every number has a plain meaning: a weekend day adds about 12 units; a DHA pharmacy sells about 30 more than a Saddar one. This **interpretability** is the great strength of linear models. You can explain a prediction to a pharmacy owner line by line.

```python
new_day = pd.DataFrame([{
    "temperature_c": 8.0, "price_pkr": 120, "is_holiday": 0, "is_weekend": 1, "area": "DHA",
}])
print(model.predict(new_day).round(1))      # [121.5]  → stock at least ~120 packs
```

> **Common mistake:** Passing a single row as a list or a 1-D array, such as `model.predict([8.0, 120, 0, 1, "DHA"])`. scikit-learn always expects a **2-D** table: rows × columns. Use a DataFrame with the same column names as training (as above) or `np.array([...]).reshape(1, -1)` for pure-number models.

### Beyond straight lines

Linear regression can only draw flat surfaces. If sales rise and then fall with temperature, it misses the curve. Options, from simplest:

- Add **polynomial features** (`temperature²`) with `PolynomialFeatures`, then fit a linear model on them.
- Use a **tree-based regressor** (`RandomForestRegressor`, `HistGradientBoostingRegressor`, `XGBRegressor`), covered in section 37.12. Every classifier there has a regression twin.

> **In one line:** Linear regression predicts a weighted sum of features, learns the weights by minimising squared error (exactly or by gradient descent), and is easy to explain.

## 37.9 Evaluating regression models

You never judge a model by looking at a few predictions. You compute **metrics** on the test set and compare them with a **baseline**.

| Metric | Formula (in words) | Units | Reading it |
|---|---|---|---|
| **MAE** (mean absolute error) | Average of \|prediction - truth\| | Same as the label | "On average we are 6.5 packs off" |
| **MSE** (mean squared error) | Average of (prediction - truth)² | Label squared | Punishes big errors; used as a training loss |
| **RMSE** (root MSE) | √MSE | Same as the label | Like MAE but big misses count more |
| **R²** (coefficient of determination) | 1 - (model's squared error / baseline's squared error) | None | 1 = perfect, 0 = no better than predicting the mean, < 0 = worse |
| **MAPE** (mean absolute percentage error) | Average of \|error\| / \|truth\| | % | Intuitive, but explodes when the truth is near 0 |

```python
from sklearn.dummy import DummyRegressor
from sklearn.metrics import (
    mean_absolute_error, mean_squared_error, r2_score, root_mean_squared_error,
)

baseline = DummyRegressor(strategy="mean").fit(X_train, y_train)   # always predicts the mean

for name, m in [("baseline", baseline), ("linear", model)]:
    pred = m.predict(X_test)
    print(
        f"{name:9s} MAE={mean_absolute_error(y_test, pred):6.2f} "
        f"MSE={mean_squared_error(y_test, pred):6.1f} "
        f"RMSE={root_mean_squared_error(y_test, pred):6.2f} "
        f"R2={r2_score(y_test, pred):6.3f}"
    )
```

```text
baseline  MAE= 21.28 MSE= 673.6 RMSE= 25.95 R2=-0.010
linear    MAE=  6.51 MSE=  78.9 RMSE=  8.88 R2= 0.882
```

The baseline is off by 21 packs on average; the model by 6.5. R² of 0.88 means the model explains 88% of the variation in daily sales. The remaining error is close to the random noise we deliberately added (standard deviation 8), so no model could do much better on this data.

> **Difference:** **MAE vs RMSE.** Both are in the label's units. **MAE** treats every pack of error the same, so one terrible day counts as much as several slightly wrong days; it is easy to explain to non-technical people. **RMSE** squares errors before averaging, so it grows sharply when there are a few big misses. Use RMSE when big errors are especially costly (running out of insulin), MAE when all errors cost about the same. If RMSE is much larger than MAE, a few predictions are very wrong; go and look at them.

> **Common mistake:** Reporting R² alone. R² of 0.9 sounds great, but if the label ranges from 0 to 10,000 your typical error may still be 500 units. Always report an error in real units (MAE or RMSE) next to R², and always next to a baseline.

> **Note:** `root_mean_squared_error` was added in scikit-learn 1.4. In older code you will see `mean_squared_error(y, pred, squared=False)`, an option that newer versions have removed. If you are stuck on an old version, `np.sqrt(mean_squared_error(y, pred))` works everywhere.

> **In one line:** Judge regression with MAE or RMSE in real units plus R², always on the test set and always against a "predict the mean" baseline.

## 37.10 Classification with logistic regression

Classification predicts a category. The workhorse for binary classification is **logistic regression**: a linear model whose output is squeezed into a probability between 0 and 1.

> **The problem it solved:** Linear regression can output any number, such as -0.4 or 1.7, which makes no sense as a probability of "responds" or "is a scam". Statisticians had used the S-shaped **logistic function** since the 1800s to model population growth. In 1958 the British statistician David Cox published the regression analysis of binary outcomes with it, giving what we call logistic regression. It became the standard model in medicine, credit scoring and, later, spam filtering and click prediction, because it is fast, gives probabilities and its weights can be explained.

### From a score to a probability

Logistic regression first computes the same weighted sum as linear regression, called the **logit** or score `z`. Then it passes `z` through the **sigmoid** function (Chapter 36):

```text
z = w · x + b                       any number from -∞ to +∞
p = sigmoid(z) = 1 / (1 + e^(-z))   a probability from 0 to 1

  p
1.0│                        ●●●●●●●
   │                   ●●●●
0.5│ - - - - - - - - ●- - - - - -   z = 0  →  p = 0.5
   │            ●●●●
0.0│●●●●●●●●●●●
   └───────────────────────────────▶ z
   -6          -2   0   2          6
```

The prediction is "class 1" when `p` is above a **threshold**, 0.5 by default. You will see shortly that 0.5 is often the wrong threshold.

### The loss: log loss (cross-entropy)

Squared error works badly with probabilities. Logistic regression minimises **log loss**, also called **binary cross-entropy** (Chapter 36):

```text
loss = -(1/n) · Σ [ yᵢ · log(pᵢ) + (1 - yᵢ) · log(1 - pᵢ) ]

If y = 1 and p = 0.99 → loss ≈ 0.01   (confident and right: tiny loss)
If y = 1 and p = 0.01 → loss ≈ 4.6    (confident and wrong: huge loss)
```

Log loss punishes **confident mistakes** very hard, which pushes the model towards honest probabilities. Its gradient happens to have the same simple form as linear regression's, `(p - y)` times the features, so gradient descent looks almost identical:

```python
import numpy as np
import pandas as pd

donors = pd.read_csv("data/raw/bloodbridge_responses.csv")
X = donors[["distance_km", "days_since_donation", "past_response_rate"]].to_numpy()
y = donors["responded"].to_numpy()
X = (X - X.mean(axis=0)) / X.std(axis=0)         # standardise for gradient descent


def sigmoid(z):
    return 1 / (1 + np.exp(-z))


w, b, lr = np.zeros(X.shape[1]), 0.0, 0.5
for epoch in range(1000):
    p = sigmoid(X @ w + b)                                     # predicted probabilities
    loss = -np.mean(y * np.log(p + 1e-12) + (1 - y) * np.log(1 - p + 1e-12))
    error = p - y                                              # same shape as linear regression
    w -= lr * (X.T @ error) / len(y)
    b -= lr * error.mean()

print(round(loss, 4), w.round(2))     # 0.2809 [-0.78 -0.43  0.69]
```

The signs make sense: more distance and more days since the last donation lower the chance of responding; a higher past response rate raises it.

### Logistic regression with scikit-learn

```python
# src/train_donors.py
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

donors = pd.read_csv("data/raw/bloodbridge_responses.csv")
donors["is_night"] = ((donors["request_hour"] < 7) | (donors["request_hour"] >= 23)).astype(int)

numeric = ["distance_km", "days_since_donation", "past_response_rate", "is_night"]
categorical = ["blood_group"]
X, y = donors[numeric + categorical], donors["responded"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42
)

prep = ColumnTransformer([
    ("num", StandardScaler(), numeric),
    ("cat", OneHotEncoder(handle_unknown="ignore"), categorical),
])
clf = Pipeline([("prep", prep), ("model", LogisticRegression(max_iter=1000))])
clf.fit(X_train, y_train)

proba = clf.predict_proba(X_test)[:, 1]   # column 1 = probability of class 1 ("responded")
pred = clf.predict(X_test)                # 0/1 using the default 0.5 threshold
```

```python
donor = pd.DataFrame([{
    "distance_km": 1.2, "days_since_donation": 200,
    "past_response_rate": 0.8, "is_night": 0, "blood_group": "O+",
}])
print(clf.predict_proba(donor).round(3))     # [[0.171 0.829]] → 83% likely to respond
```

> **Difference:** **`predict` vs `predict_proba` vs `decision_function`.** `predict` returns the final class (0 or 1) using a fixed threshold. `predict_proba` returns a probability for each class, one column per class, in the order of `clf.classes_`. `decision_function` returns the raw score `z` before the sigmoid. For any product decision ("notify the top 20", "warn if above 0.3"), use `predict_proba` and choose the threshold yourself.

> **Tip:** `max_iter=1000` avoids the common `ConvergenceWarning`, which means the solver stopped before reaching the minimum. Scaling numeric features usually fixes it too, and is the better fix.

> **In one line:** Logistic regression is a linear score passed through a sigmoid, trained with log loss, giving a probability you can threshold.

## 37.11 Classification metrics and which to use when

This section matters more than any algorithm in this chapter. Pick the wrong metric and you will proudly ship a useless model.

### Accuracy and the trap of imbalanced data

**Accuracy** is the share of predictions that are correct. Look at what happens on the BloodBridge test set:

```python
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score

dummy = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
print(accuracy_score(y_test, dummy.predict(X_test)))   # 0.896
print(accuracy_score(y_test, pred))                    # 0.893
```

A "model" that always says "nobody will respond" scores **89.6%**, slightly *better* than our logistic regression. It is also completely useless: it never finds a single donor. Accuracy hides this because 90% of the examples are negative.

> **Common mistake:** Reporting accuracy on imbalanced data. A fraud model with 99.9% accuracy may simply be predicting "not fraud" for everything when fraud is 0.1% of transactions. Always look at the class balance first, and use the confusion matrix, precision, recall and PR-AUC instead.

### The confusion matrix

A **confusion matrix** counts the four possible outcomes of a binary prediction. Call the class you care about (responds, scam, fraud) **positive**.

```text
                          PREDICTED
                   negative (0)      positive (1)
              ┌──────────────────┬──────────────────┐
 ACTUAL  neg  │  TN  true neg    │  FP  false pos   │
         (0)  │  correctly safe  │  false alarm     │
              ├──────────────────┼──────────────────┤
         pos  │  FN  false neg   │  TP  true pos    │
         (1)  │  missed!         │  correctly found │
              └──────────────────┴──────────────────┘
```

```python
from sklearn.metrics import confusion_matrix

print(confusion_matrix(y_test, pred))
# [[886  10]      886 TN, 10 FP
#  [ 97   7]]     97 FN,  7 TP   ← found only 7 of 104 responders
```

scikit-learn puts actual classes in rows and predicted classes in columns, in sorted label order (0 first). `confusion_matrix(y_test, pred).ravel()` returns `tn, fp, fn, tp` in that order.

### Precision, recall and F1

```text
precision = TP / (TP + FP)    Of everything I flagged, how much was right?
recall    = TP / (TP + FN)    Of everything I should have found, how much did I find?
F1        = 2 · precision · recall / (precision + recall)    (harmonic mean)
```

```python
from sklearn.metrics import classification_report, f1_score, precision_score, recall_score

print(precision_score(y_test, pred), recall_score(y_test, pred), f1_score(y_test, pred))
# 0.412  0.067  0.116   → when it says "responds" it is right 41% of the time,
#                          but it finds only 6.7% of the real responders
```

> **Analogy:** Think of a fishing net. **Recall** is how many of the fish in the lake you caught. **Precision** is how much of what is in your net is actually fish rather than old shoes. A huge net catches every fish (high recall) and many shoes (low precision). A tiny net held over one spot catches only fish (high precision) but very few of them (low recall).

> **Difference:** **Precision vs recall.** **Precision** is about **false alarms**: low precision means many innocent items were flagged. **Recall** (also called **sensitivity** or **true positive rate**) is about **misses**: low recall means many real positives slipped through. You can almost always increase one by lowering the other, by moving the threshold. Which one matters more is a **product decision** based on the cost of each mistake, not a technical one.

> **Difference:** **F1 vs accuracy.** **Accuracy** counts all correct predictions, so on imbalanced data it is dominated by the easy majority class. **F1** ignores true negatives entirely and combines precision and recall of the positive class, so it only becomes high when the model finds positives *and* is mostly right about them. Use F1 (or PR-AUC) when positives are rare; accuracy is fine only when classes are roughly balanced and both mistakes cost about the same.

### The threshold is a dial

The 0.5 threshold is arbitrary. Here is the same model with different thresholds:

```python
for t in [0.5, 0.3, 0.2, 0.15, 0.1]:
    p = (proba >= t).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, p).ravel()
    print(t, tp, fp, fn, round(precision_score(y_test, p), 3), round(recall_score(y_test, p), 3))
```

```text
threshold   TP    FP    FN   precision   recall
   0.50      7    10    97     0.412      0.067
   0.30     28    51    76     0.354      0.269
   0.20     44   109    60     0.288      0.423
   0.15     51   166    53     0.235      0.490
   0.10     69   264    35     0.207      0.663
```

Lowering the threshold finds more responders (recall up) at the cost of more false alarms (precision down). The model did not change; only the decision rule did.

> **Real-world example:** For **BloodBridge**, the real question is not "0 or 1" but "which donors should we notify first?". Ranking the test donors by predicted probability and taking the top 20 gives a precision of 0.45: 9 of the 20 respond. Taking the 20 *nearest* donors gives 0.15: only 3 respond. The model triples the useful responses per notification, which means less notification fatigue for donors and faster help for patients. This "precision at k" is often the most honest metric for ranking problems.

### ROC curve and ROC-AUC

The **ROC curve** (receiver operating characteristic) plots recall (true positive rate) against the **false positive rate** (`FP / (FP + TN)`) for every possible threshold. The **area under the curve** (ROC-AUC) summarises it in one number.

```text
 TPR (recall)
 1.0│            ●●●●●●●●●●●     good model: bends towards the top-left
    │       ●●●●       ....
    │    ●●●      .....
    │  ●●    .....                ..... random guessing: the diagonal
    │ ●  ....                           (AUC = 0.5)
    │●...
 0.0└───────────────────────▶ FPR
    0.0                    1.0
```

ROC-AUC has a lovely plain meaning: **the probability that a randomly chosen positive gets a higher score than a randomly chosen negative**. 0.5 is random, 1.0 is perfect ranking.

```python
from sklearn.metrics import average_precision_score, roc_auc_score

print(roc_auc_score(y_test, proba))             # 0.763  (needs probabilities, not 0/1)
print(average_precision_score(y_test, proba))   # 0.288  (PR-AUC; baseline = 0.104)
```

> **Difference:** **ROC-AUC vs PR-AUC.** **ROC-AUC** uses the false positive rate, which divides by the number of negatives; when negatives are 99% of the data, even many false alarms barely move it, so ROC-AUC can look great on very imbalanced problems. **PR-AUC** (average precision) plots precision against recall and ignores true negatives; its baseline equals the positive rate (0.104 here), so a score of 0.29 is almost three times better than random. For rare positives such as fraud, scams and BloodBridge responses, report PR-AUC as well.

> **The problem it solved:** ROC curves come from radar engineering during the Second World War. Operators had to decide whether a blip was an enemy aircraft or noise, and engineers needed a way to describe how well a receiver separated the two at every sensitivity setting, which is where the strange name "receiver operating characteristic" comes from. Medicine adopted ROC analysis for diagnostic tests, and machine learning adopted it from there.

### Multi-class metrics

For more than two classes (scam types), precision, recall and F1 are calculated per class and then averaged:

| Average | How | Use when |
|---|---|---|
| `macro` | Plain average of per-class scores | Every class matters equally, even rare ones |
| `weighted` | Average weighted by class size | You want one number reflecting the class mix |
| `micro` | Count TP/FP/FN over all classes together | Equals accuracy for single-label multi-class |

```python
print(classification_report(y_test, (proba >= 0.2).astype(int), digits=3))
```

```text
              precision    recall  f1-score   support

           0      0.929     0.878     0.903       896
           1      0.288     0.423     0.342       104

    accuracy                          0.831      1000
   macro avg      0.608     0.651     0.623      1000
weighted avg      0.862     0.831     0.845      1000
```

### Choosing the metric: think in costs

| Situation | Which mistake is worse? | Focus on |
|---|---|---|
| **ScamShield**: warn about scam SMS | Missing a scam (user loses money) | High **recall**, with precision kept acceptable |
| Email spam folder | Hiding a real email (missed job offer) | High **precision** |
| Cancer screening | Missing a disease | **Recall**, then a second, precise test |
| **BloodBridge** donor ranking | Wasting notifications | **Precision at k** (top 20) |
| **NOX** "device tampered" alert | Both: missed theft vs night-time false alarms | Precision-recall curve; pick with the client |
| Balanced classes, equal costs | Neither | Accuracy, F1 |

> **Real-world example:** In **ScamShield AI**, a false negative means a user trusts a scam and may send money or an OTP. A false positive means a genuine message from a bank shows a warning and the user double-checks. The first is far worse, so the threshold is set for high recall, for example "catch at least 95% of scams on the validation set", and then you report the precision you get at that recall. If precision falls so low that most warnings are false, users learn to ignore them, so set a floor for precision too. Section 37.18 does this with real code.

> **Remember:** Accuracy is for balanced classes. Precision counts false alarms, recall counts misses, F1 balances both, ROC-AUC and PR-AUC judge the ranking across all thresholds. The threshold is a business decision you make on the validation set.

> **In one line:** Pick the metric that measures the real cost of each mistake, read the confusion matrix, and tune the threshold instead of accepting 0.5.

## 37.12 More classification algorithms

Logistic regression is one tool. scikit-learn gives you many more behind the same `fit` / `predict_proba` interface. Each makes a different assumption about the shape of the pattern. Here are the ones every engineer should know, from simplest to strongest on tables.

### k-nearest neighbours (k-NN)

**k-NN** does not learn weights at all. To classify a new donor, it finds the `k` most similar donors in the training data (the nearest neighbours by distance between feature vectors) and lets them vote.

```text
          ●  responded           ○  did not respond          ?  new donor

    past_response_rate
      ▲
      │   ●   ●
      │     ●  ╭─────╮               k = 5: the 5 nearest points are
      │  ○    │ ● ?○ │                3 ● and 2 ○  →  predict "responds"
      │       │ ●  ○ │                (probability 3/5 = 0.6)
      │   ○   ╰─────╯   ○
      │ ○      ○     ○       ○
      └──────────────────────────────▶ distance_km
```

> **The problem it solved:** In 1951, Evelyn Fix and Joseph Hodges, working for the US Air Force, described classifying a point by looking at its nearest labelled neighbours, without assuming any formula for the data. Thomas Cover and Peter Hart proved important properties of the nearest-neighbour rule in 1967. It remains the simplest possible learner: "you are like the people most similar to you".

```python
from sklearn.neighbors import KNeighborsClassifier

knn = Pipeline([("prep", prep), ("model", KNeighborsClassifier(n_neighbors=25))])
knn.fit(X_train, y_train)
```

- **Strengths:** no training time, easy to explain ("these 25 similar donors").
- **Weaknesses:** every prediction compares with every training row, so it is slow at prediction time with big data; it **must** have scaled features (otherwise `days_since_donation`, with values in the hundreds, swamps `distance_km`); it works poorly with many features, because in high dimensions everything is far from everything (the **curse of dimensionality**).

> **Note:** The idea of "find the nearest vectors" is exactly what vector databases do with embeddings in Chapter 41, using clever indexes (HNSW) to avoid comparing against every row.

### Decision trees

A **decision tree** learns a flowchart of yes/no questions. At each step it chooses the feature and threshold that best separate the classes, measured by **Gini impurity** or **entropy** (how mixed the classes are in each group).

```python
from sklearn.tree import DecisionTreeClassifier, export_text

cols = ["distance_km", "days_since_donation", "past_response_rate"]
tree = DecisionTreeClassifier(max_depth=2, random_state=42)
tree.fit(X_train[cols], y_train)            # trees do not need scaling
print(export_text(tree, feature_names=cols, show_weights=True))
```

```text
|--- past_response_rate <= 0.41
|   |--- distance_km <= 3.97
|   |   |--- weights: [1009.00, 144.00] class: 0
|   |--- distance_km >  3.97
|   |   |--- weights: [1906.00, 72.00] class: 0
|--- past_response_rate >  0.41
|   |--- distance_km <= 3.77
|   |   |--- weights: [209.00, 133.00] class: 0
|   |--- distance_km >  3.77
|   |   |--- weights: [462.00, 65.00] class: 0
```

Read it like code. Donors with a past response rate above 0.41 who live within 3.77 km responded 133 times out of 342 (39%). Donors with a low response rate living more than 3.97 km away responded 72 times out of 1,978 (3.6%). Every leaf still predicts "class 0" because no leaf has a majority of responders, but `predict_proba` returns those leaf percentages, which is what you would use to rank.

> **The problem it solved:** Doctors, bankers and engineers wanted models they could read and audit, not black boxes. In 1984, Leo Breiman, Jerome Friedman, Richard Olshen and Charles Stone published **CART** (Classification and Regression Trees), and around the same time Ross Quinlan developed **ID3** (1986) and later C4.5. Trees handle numbers and categories, need no scaling and capture interactions ("far away *and* low response rate") automatically.

- **Strengths:** readable, no scaling, handles non-linear patterns and interactions.
- **Weaknesses:** a deep tree memorises the training data; a single tree is **unstable** (a few changed rows can produce a completely different tree).

```text
max_depth    train ROC-AUC    test ROC-AUC
    1            0.646           0.609
    2            0.730           0.677
    4            0.795           0.699      ← best test score
    8            0.892           0.599
   12            0.972           0.540
 no limit        1.000           0.513      ← memorised the training set
```

An unlimited tree scores a perfect 1.0 on training data and almost random on test data: textbook overfitting (section 37.13).

### Random forests

A **random forest** trains hundreds of different trees and averages their votes. Each tree sees a random sample of the rows (drawn with replacement, called **bootstrapping**) and, at each split, only a random subset of the features. Individual trees overfit in different directions; averaging cancels much of that out. Training many models on bootstrapped samples and averaging them is called **bagging** (bootstrap aggregating).

> **The problem it solved:** Single trees were readable but unstable and overfit easily. Leo Breiman introduced bagging in 1996 and **random forests** in 2001, adding the random choice of features at each split so the trees disagree more and the average is more reliable. Random forests became one of the most popular algorithms in industry because they work well with almost no tuning.

```python
from sklearn.ensemble import RandomForestClassifier

rf = Pipeline([
    ("prep", prep),
    ("model", RandomForestClassifier(
        n_estimators=300,         # number of trees
        min_samples_leaf=5,       # each leaf needs ≥ 5 rows: limits memorising
        n_jobs=-1,                # use every CPU core
        random_state=42,
    )),
])
rf.fit(X_train, y_train)
```

### Gradient boosting and XGBoost

**Boosting** also combines many trees, but **in sequence**: each new small tree is trained to fix the errors the previous trees still make. The final prediction adds up all the trees, each scaled down by a **learning rate**.

```text
Bagging (random forest)            Boosting (gradient boosting)

 data ─┬─▶ tree 1 ─┐                data ─▶ tree 1 ─▶ errors
       ├─▶ tree 2 ─┼─▶ average                 │
       ├─▶ tree 3 ─┤                           ▼
       └─▶ ...   ──┘                     tree 2 fixes errors ─▶ errors
                                               │
 independent, in parallel                      ▼
 reduces variance                        tree 3 fixes errors ─▶ ...

                                          sequential, each builds on the last
                                          reduces bias
                                          prediction = sum of all trees
```

> **The problem it solved:** In the 1990s, researchers asked whether many "weak" models, each only slightly better than guessing, could be combined into a strong one. AdaBoost (Freund and Schapire) showed they could. Jerome Friedman generalised the idea as **gradient boosting** around 1999 to 2001: each tree follows the gradient of the loss. In 2014, Tianqi Chen released **XGBoost**, a fast, regularised implementation that dominated machine learning competitions on table data. Microsoft's **LightGBM** and Yandex's **CatBoost** followed in 2017. On tabular data, gradient boosted trees are still usually the strongest choice, often beating deep learning.

scikit-learn includes a fast implementation, `HistGradientBoostingClassifier`, which also handles missing values by itself:

```python
from sklearn.ensemble import HistGradientBoostingClassifier

hgb = Pipeline([
    ("prep", prep),
    ("model", HistGradientBoostingClassifier(
        learning_rate=0.05,      # smaller steps: more trees needed, usually better
        max_iter=300,            # maximum number of trees
        max_leaf_nodes=15,       # size of each tree
        early_stopping=True,     # stop when an internal validation score stops improving
        random_state=42,
    )),
])
hgb.fit(X_train, y_train)
```

XGBoost follows the scikit-learn interface too, so it drops into the same pipeline:

```python
from xgboost import XGBClassifier      # pip install xgboost

xgb = Pipeline([
    ("prep", prep),
    ("model", XGBClassifier(
        n_estimators=400,
        learning_rate=0.05,
        max_depth=4,
        subsample=0.8,               # each tree sees 80% of the rows
        colsample_bytree=0.8,        # and 80% of the features
        eval_metric="logloss",
        random_state=42,
    )),
])
xgb.fit(X_train, y_train)
```

> **Difference:** **Random forest vs gradient boosting.** A **random forest** builds deep trees **independently** and averages them; it reduces variance, is hard to overfit and works well with default settings. **Gradient boosting** builds shallow trees **one after another**, each correcting the last; it reduces bias and is usually more accurate, but it can overfit if you add too many trees or use a high learning rate, so it needs early stopping and some tuning. Start with a random forest for a quick strong baseline; use gradient boosting when you want the last few points of accuracy.

> **Difference:** **XGBoost vs LightGBM vs CatBoost vs scikit-learn's HistGradientBoosting.** All four are gradient boosted trees. **XGBoost** is the most widely used and well documented. **LightGBM** is often fastest on large datasets. **CatBoost** handles categorical columns especially well with little preprocessing. **HistGradientBoosting** needs no extra install and is good enough for most projects. Differences in accuracy are usually small compared with differences from better features.

### Support vector machines (overview)

A **support vector machine** (SVM) finds the boundary that separates the classes with the **widest possible margin**. Only the points closest to the boundary, the **support vectors**, decide where it goes. With the **kernel trick**, an SVM can draw curved boundaries by implicitly mapping points into a higher-dimensional space.

```text
      ○  ○            ●  ●
   ○    ○  ○ ┆      ┆   ●   ●
     ○    ○  ┆      ┆ ●   ●            the widest "street" between the classes;
   ○   ○     ┆  ──  ┆    ●             the points on its edges are the
      ○     ○┆      ┆●     ●           support vectors
             margin
```

> **The problem it solved:** Corinna Cortes and Vladimir Vapnik published the modern soft-margin SVM in 1995, based on Vapnik's statistical learning theory. Through the late 1990s and 2000s, SVMs were the best general-purpose classifiers, especially for text and small, high-dimensional datasets.

```python
from sklearn.svm import LinearSVC

svm = Pipeline([("prep", prep), ("model", LinearSVC(C=1.0))])
svm.fit(X_train, y_train)
scores = svm.decision_function(X_test)      # margin scores; roc_auc_score accepts these
```

SVMs work well on text (a `LinearSVC` on TF-IDF is a classic strong baseline), but kernel SVMs (`SVC(kernel="rbf")`) become very slow beyond tens of thousands of rows, need scaled features and do not output probabilities directly. For tables, gradient boosting has mostly replaced them.

> **Note:** Recent scikit-learn versions deprecate `SVC(probability=True)`. If you need calibrated probabilities from an SVM, wrap it: `CalibratedClassifierCV(SVC(), ensemble=False)`.

### Naive Bayes

**Naive Bayes** applies **Bayes' theorem** (Chapter 36) with a strong simplifying assumption: given the class, every feature is independent of every other. For spam, it asks: "how often does the word 'OTP' appear in scam messages compared with safe ones?" and multiplies such evidence for every word.

```text
P(scam | words) ∝ P(scam) · P("account" | scam) · P("blocked" | scam) · ...

The "naive" part: it pretends each word appears independently,
which is false (e.g. "account" and "blocked" often appear together),
but the ranking of scam vs safe is still often very good.
```

> **The problem it solved:** By the early 2000s, email spam was overwhelming inboxes and hand-written filter rules could not keep up. In 2002, Paul Graham's essay "A Plan for Spam" popularised statistical filtering with word probabilities, and Bayesian spam filters spread into mail clients and servers. They were cheap, learned from each user's own "mark as spam" clicks, and adapted as spammers changed their words.

```python
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

nb = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))   # alpha = smoothing
# nb.fit(train_texts, train_labels) → used in section 37.18
```

| Variant | Features | Typical use |
|---|---|---|
| `MultinomialNB` | Word counts or TF-IDF | Text classification, spam |
| `BernoulliNB` | 0/1 "word present or not" | Short texts |
| `ComplementNB` | Word counts | Text with imbalanced classes |
| `GaussianNB` | Continuous numbers | Quick baseline on numeric tables |

**Smoothing** (`alpha`) adds a small count to every word so that a word never seen in training scam messages does not give a probability of exactly zero and wipe out all other evidence.

### Comparing the algorithms

The same BloodBridge split, scored on the test set (higher is better):

```text
model               train ROC-AUC   test ROC-AUC   test PR-AUC   fit time
logistic                0.809          0.763          0.288       0.1 s
k-NN (k=25)             0.834          0.724          0.230       0.4 s
tree (depth 4)          0.795          0.699          0.195       0.1 s
tree (no limit)         1.000          0.539          0.115       0.1 s
random forest           0.966          0.729          0.266       1.9 s
hist gradient boost     0.969          0.725          0.283       1.0 s
Gaussian NB             0.789          0.712          0.257       0.1 s
```

Logistic regression wins here. That is not a fluke: the data generator *is* a logistic formula, so the simplest model matches the truth exactly, and the flexible models spend their power fitting noise (notice their high training scores). On real data with curved patterns and interactions, gradient boosting usually wins. The lesson is to **always try a simple model first** and let the validation score, not fashion, decide.

| Algorithm | Needs scaling | Interpretable | Handles non-linear | Speed (train / predict) | Good first choice for |
|---|---|---|---|---|---|
| Logistic / linear regression | Yes | High | No (unless you add features) | Fast / fast | Baselines, text with TF-IDF |
| k-NN | Yes | Medium | Yes | None / slow | Small data, recommendations |
| Decision tree | No | High (if shallow) | Yes | Fast / fast | Explaining rules |
| Random forest | No | Medium | Yes | Medium / medium | Strong default for tables |
| Gradient boosting (XGBoost) | No | Medium | Yes | Medium / fast | Best accuracy on tables |
| SVM | Yes | Low | Yes (kernels) | Slow on big data | Text, small datasets |
| Naive Bayes | No | High | No | Very fast / very fast | Text, spam, tiny data |

> **Tip:** To see which features matter in any model, use **permutation importance**: shuffle one column at a time in the test set and measure how much the score drops. It works for every model and is more trustworthy than a tree's built-in `feature_importances_`, which favours columns with many distinct values. `from sklearn.inspection import permutation_importance` then `permutation_importance(rf, X_test, y_test, scoring="roc_auc", n_repeats=5, random_state=42)`. On our forest it ranks `distance_km` first and correctly finds that `blood_group` contributes nothing.

> **In one line:** Try a linear model first, then a random forest and gradient boosting; k-NN, SVM and Naive Bayes each shine in their own niche, and the validation score decides.

> **From the past:** In October 2006 **Netflix** launched the **Netflix Prize**: one million US dollars for any team that could predict users' film ratings 10% more accurately than its own recommendation system. Thousands of teams competed, and in 2009 the prize went to a merged team called BellKor's Pragmatic Chaos, whose solution blended a very large number of models. In 2012 Netflix wrote on its engineering blog that it had adopted a couple of the simpler methods found early in the contest, but never put the full winning blend into production. The extra accuracy was not worth the engineering effort to run and maintain it. The lesson for you: the best validation score is not the only goal. A slightly weaker model that is fast, simple and easy to retrain is often the better product choice.

## 37.13 Overfitting, underfitting and regularisation

### The two ways to fail

Remember the student. **Underfitting** is the student who did not study enough: she fails the practice questions *and* the exam. **Overfitting** is the student who memorised the practice book word for word: perfect at home, lost when the exam asks the same idea in different words.

| | Training score | Validation / test score | Cause | Fix |
|---|---|---|---|---|
| **Underfitting** | Poor | Poor | Model too simple, weak features, too much regularisation | Better features, a more flexible model, less regularisation, train longer |
| **Good fit** | Good | Slightly lower, close | Right complexity | Ship it |
| **Overfitting** | Excellent | Much worse | Model too flexible for the amount of data, noise memorised | More data, simpler model, regularisation, early stopping, fewer features |

You already saw both in the decision tree table (section 37.12): depth 1 underfits (0.65 train, 0.61 test), unlimited depth overfits (1.00 train, 0.51 test), and depth 4 is the sweet spot.

Here is a clearer demonstration with regression. We fit 20 noisy points that truly follow a straight line, using polynomials of different degrees:

```python
import numpy as np
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

rng = np.random.default_rng(7)


def make(n):
    temp = rng.uniform(0, 40, n)
    units = 150 - 2.2 * temp + rng.normal(0, 8, n)   # the truth is a straight line
    return temp.reshape(-1, 1), units


X_train, y_train = make(20)       # small training set
X_test, y_test = make(500)

candidates = {
    "degree 1": (1, LinearRegression()),
    "degree 4": (4, LinearRegression()),
    "degree 15": (15, LinearRegression()),
    "degree 15 + ridge": (15, Ridge(alpha=1.0)),
    "degree 15 + lasso": (15, Lasso(alpha=1.0, max_iter=200_000)),
}
for name, (degree, reg) in candidates.items():
    m = make_pipeline(StandardScaler(), PolynomialFeatures(degree), StandardScaler(), reg)
    m.fit(X_train, y_train)
    train_rmse = root_mean_squared_error(y_train, m.predict(X_train))
    test_rmse = root_mean_squared_error(y_test, m.predict(X_test))
    print(f"{name:18s} train={train_rmse:6.2f}  test={test_rmse:8.2f}")
```

```text
degree 1           train=  6.35  test=    9.05
degree 4           train=  5.56  test=    9.61
degree 15          train=  3.91  test= 7896.93     ← memorised 20 points
degree 15 + ridge  train=  5.82  test=    8.62     ← regularisation rescued it
degree 15 + lasso  train=  5.95  test=    9.38
```

The degree-15 curve passes close to every training point, so its training error is the lowest, but between and beyond those points it swings wildly and its test error explodes. Adding **regularisation** to the very same model brings the test error back to the level of the straight line.

```text
 underfit                good fit                 overfit
 (too simple)            (just right)             (memorises noise)

  •   •                   •   •                    •╮  •╭╮
 ───────────              ╲•                      ╱ ╰╮╭╯ ╰•
     •    •   •            ╲  •                  •   ╰╯    ╲  ╭•
  •      •                  ╲•   •                          ╰─╯
                             ╲
```

### The bias-variance trade-off

The error of a model on new data comes from three sources:

```text
expected test error  =  bias²  +  variance  +  irreducible noise

bias      error from wrong assumptions: a straight line for a curved pattern
variance  error from sensitivity to the particular training sample:
          train on different data, get a very different model
noise     randomness in the labels that no model can predict
```

> **Analogy:** Picture throwing darts. **High bias**: all your darts land close together, but far from the bullseye, because your aim is consistently off. **High variance**: your darts are scattered all over the board; on average they centre on the bullseye, but any single throw may be far away. A good player has both low bias and low variance. Simple models are the consistent-but-off player; very flexible models are the scattered player.

| | Low variance | High variance |
|---|---|---|
| **Low bias** | The goal | Flexible model, not enough data (deep tree) |
| **High bias** | Too simple (linear model on a curved pattern) | The worst of both |

Making a model more flexible lowers bias and raises variance; making it simpler does the opposite. Your job is to find the level of complexity where the total is smallest, and you find it with validation data, not by thinking.

> **Difference:** **Bias vs variance.** **Bias** is systematic error from a model that is too simple to represent the truth; it shows as a *poor training score*. **Variance** is error from a model that reacts too much to the particular training rows; it shows as a *big gap between training and validation scores*. More data reduces variance but not bias. Better features or a more flexible model reduce bias.

> **Note:** "Bias" here is a statistical term. It is not the same as **unfair bias** against groups of people, which is about data and decisions and is covered under responsible AI in Chapter 43. It is also not the bias term `b` in `w · x + b`. Three different meanings, one word.

### Regularisation

**Regularisation** adds a penalty for large weights to the loss, so the model prefers simpler explanations unless the data strongly supports a complicated one.

```text
Ridge (L2):   loss = MSE + α · Σ wⱼ²        shrinks all weights towards 0
Lasso (L1):   loss = MSE + α · Σ |wⱼ|       pushes some weights to exactly 0
Elastic net:  a mix of both                 (ElasticNet, l1_ratio)

α (alpha) = strength of the penalty. α = 0 means no regularisation.
```

In the demo above, Lasso kept only 2 of the 16 polynomial weights and set the rest to exactly zero, which means it did **feature selection** by itself.

> **Difference:** **L1 (Lasso) vs L2 (Ridge) regularisation.** **L2** shrinks every weight smoothly but rarely to exactly zero; it is the safe default and handles correlated features well by sharing weight between them. **L1** drives unhelpful weights to exactly zero, producing a sparse, easier-to-read model that uses fewer features; with strongly correlated features it tends to pick one arbitrarily. Use L2 by default, L1 when you want automatic feature selection, elastic net when you want some of both.

> **Common mistake:** Misreading `C` in `LogisticRegression` and `SVC`. It is the **inverse** of regularisation strength: **small `C` = strong regularisation**, large `C` = weak. In `Ridge` and `Lasso`, `alpha` works the other way round: large `alpha` = strong. Check the documentation every time you tune either one.

Every model family has its own regularisation knobs:

| Model | Main ways to reduce overfitting |
|---|---|
| Linear / logistic regression | `alpha` (Ridge, Lasso), `C` (logistic), fewer features |
| Decision tree | `max_depth`, `min_samples_leaf`, `min_samples_split` |
| Random forest | `min_samples_leaf`, `max_features`, more trees (does not overfit by adding trees) |
| Gradient boosting | Lower `learning_rate`, `max_depth` / `max_leaf_nodes`, early stopping, `subsample`, L2 penalty |
| k-NN | Larger `k` |
| Neural networks | Weight decay, dropout, early stopping (Chapter 38) |

### Learning curves: is more data worth it?

A **learning curve** plots training and validation scores as the training set grows. It tells you whether to spend money on more labelled data.

```python
from sklearn.model_selection import learning_curve

sizes, train_scores, val_scores = learning_curve(
    clf, X_train, y_train, cv=5, scoring="roc_auc",
    train_sizes=[0.1, 0.25, 0.5, 0.75, 1.0], random_state=42, shuffle=True,
)
for n, tr, va in zip(sizes, train_scores.mean(axis=1), val_scores.mean(axis=1)):
    print(f"{n:5d} rows  train={tr:.3f}  val={va:.3f}")
```

```text
 score
   ▲  train ─────────╮___________          gap still closing at the right:
   │                     ‾‾‾‾‾‾‾‾‾‾‾       more data will help (high variance)
   │            ________..........
   │      ____‾‾  validation
   │  __‾‾                                 both flat and low:
   │‾                                      more data will NOT help (high bias);
   └──────────────────────────────▶        improve features or the model
                 training set size
```

> **Real-world example:** For **ScamShield AI**, a learning curve on 2,000 labelled messages that is still rising strongly says "label another 2,000 messages before trying a fancier model". If it is already flat, extra labelling money is better spent on new kinds of features (URLs, sender patterns) or on an LLM for the hard cases (Chapter 40).

> **In one line:** Underfitting is high bias, overfitting is high variance; regularisation, simpler models and more data move you towards the sweet spot, and validation scores tell you where it is.

## 37.14 Cross-validation and hyperparameter tuning

### Cross-validation

One validation split is one measurement, and measurements are noisy. With 750 validation rows and only about 78 positives, a lucky or unlucky split can move the score by several points. **k-fold cross-validation** repeats the measurement `k` times on different parts of the training data.

```text
5-fold cross-validation on the TRAINING data (test set stays sealed)

 fold 1:  [VALID][train][train][train][train]   → score 1
 fold 2:  [train][VALID][train][train][train]   → score 2
 fold 3:  [train][train][VALID][train][train]   → score 3
 fold 4:  [train][train][train][VALID][train]   → score 4
 fold 5:  [train][train][train][train][VALID]   → score 5

 report: mean ± standard deviation of the 5 scores
 every row is used for validation exactly once
```

```python
from sklearn.model_selection import StratifiedKFold, cross_val_score, cross_validate

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)  # keeps the 10% positive rate

scores = cross_val_score(clf, X_train, y_train, cv=cv, scoring="roc_auc")
print(scores.round(3), scores.mean().round(3), "±", scores.std().round(3))
# [0.788 0.823 0.815 0.794 0.797] 0.804 ± 0.013

# Several metrics at once, plus training scores to spot overfitting
res = cross_validate(
    clf, X_train, y_train, cv=cv,
    scoring=["roc_auc", "average_precision"], return_train_score=True,
)
print({k: round(v.mean(), 3) for k, v in res.items() if k.startswith(("train_", "test_"))})
# {'test_roc_auc': 0.804, 'train_roc_auc': 0.809,
#  'test_average_precision': 0.369, 'train_average_precision': 0.375}
```

The five fold scores range from 0.788 to 0.823. Our single test split gave 0.763, below every fold: that test split happens to be harder than average. This is exactly why a single split can mislead you, and why the scores of two models that differ by less than about one standard deviation should be treated as a tie.

> **Difference:** **`cross_val_score` vs `cross_validate`.** `cross_val_score` returns an array of scores for **one** metric. `cross_validate` returns a dictionary with **several** metrics, fit and score times and, with `return_train_score=True`, training scores, which let you see the train-validation gap (overfitting) without a separate experiment.

| Splitter | Use when |
|---|---|
| `KFold` | Regression, rows independent |
| `StratifiedKFold` | Classification, especially imbalanced |
| `GroupKFold` / `StratifiedGroupKFold` | Several rows per user, device or donor |
| `TimeSeriesSplit` | Time-ordered data: always validate on the future |
| `RepeatedStratifiedKFold` | Small datasets: repeat k-fold with different shuffles for a stabler mean |

> **Common mistake:** Preprocessing the whole training set before cross-validation, for example fitting a `TfidfVectorizer` or `StandardScaler` on `X_train` and then cross-validating only the model. In every fold, the vectoriser has already seen the validation rows, so the scores are optimistic. Put the preprocessing **inside** the `Pipeline` that you pass to `cross_val_score`; scikit-learn then refits it on each fold's training part only.

### Hyperparameters and how to tune them

**Hyperparameters** are the settings you choose: `C`, `max_depth`, `n_neighbors`, `learning_rate`. **Tuning** means trying combinations and keeping the best by cross-validation score.

> **Difference:** **Parameters vs hyperparameters.** **Parameters** are learned *by* `fit` from the data: the weights of a logistic regression, the split thresholds of a tree. **Hyperparameters** are chosen *before* `fit` by you or a search: how strong the regularisation is, how deep trees may grow. You tune hyperparameters with validation data; the training data sets the parameters.

**Grid search** tries every combination in a grid:

```python
from sklearn.model_selection import GridSearchCV

grid = GridSearchCV(
    clf,                                              # the whole pipeline
    param_grid={"model__C": [0.001, 0.01, 0.1, 1, 10, 100]},   # step name + "__" + param
    cv=cv,
    scoring="average_precision",                      # PR-AUC: right for rare positives
    n_jobs=-1,                                        # run folds in parallel
)
grid.fit(X_train, y_train)
print(grid.best_params_, round(grid.best_score_, 3))
# {'model__C': 0.001} 0.372
print(pd.DataFrame(grid.cv_results_)[["param_model__C", "mean_test_score", "std_test_score"]])
```

```text
   param_model__C  mean_test_score  std_test_score
0           0.001            0.372           0.025
1           0.010            0.370           0.022
2           0.100            0.371           0.019
3           1.000            0.369           0.017
4          10.000            0.369           0.018
5         100.000            0.368           0.018
```

All six values score within 0.004 of each other, far less than the standard deviation of about 0.02. The honest conclusion is "`C` does not matter for this problem", not "0.001 is best". With 4,000 rows and a dozen features, a logistic regression has little room to overfit. Read the whole results table, not only `best_params_`.

**Randomised search** samples a fixed number of random combinations from ranges you give. With several hyperparameters, it finds good settings much faster than a full grid, because most hyperparameters matter little and a grid wastes most of its trials on them.

```python
from scipy.stats import loguniform, randint
from sklearn.model_selection import RandomizedSearchCV

hgb = Pipeline([("prep", prep), ("model", HistGradientBoostingClassifier(random_state=42))])
search = RandomizedSearchCV(
    hgb,
    param_distributions={
        "model__learning_rate": loguniform(0.01, 0.3),     # sample on a log scale
        "model__max_leaf_nodes": randint(4, 32),
        "model__min_samples_leaf": randint(10, 100),
        "model__l2_regularization": loguniform(1e-3, 10),
    },
    n_iter=20,                     # 20 random combinations × 5 folds = 100 fits
    cv=cv,
    scoring="average_precision",
    random_state=42,
    n_jobs=-1,
)
search.fit(X_train, y_train)
print(search.best_params_, round(search.best_score_, 3))     # best PR-AUC ≈ 0.346
best_model = search.best_estimator_     # already refitted on ALL of X_train
```

> **Difference:** **Grid search vs randomised search vs Bayesian optimisation.** **Grid search** tries every combination; fine for one or two hyperparameters with a few values each. **Randomised search** tries `n_iter` random combinations; better for three or more hyperparameters on a fixed time budget. **Bayesian optimisation** (libraries such as Optuna) uses the results so far to choose the next combination to try; best when each fit is expensive. All three must use cross-validation on training data only.

> **Tip:** Search learning rates, `C` and `alpha` on a **log scale** (0.001, 0.01, 0.1, 1, 10), because their effect is multiplicative: the difference between 0.001 and 0.01 matters as much as between 1 and 10. `loguniform` does this for random search.

> **Warning:** Every time you look at the test set and change something, it stops being a test set. Tune with cross-validation on the training data, choose your final pipeline, then evaluate on the test set **once** and report that number, even if it disappoints you. A model that was chosen by peeking at the test set will perform worse in production than your report claims.

> **In one line:** Cross-validation gives a stable score with an error bar; tune hyperparameters with grid or randomised search inside cross-validation, and keep the test set for one final check.

> **Looking ahead:** Tuning is moving away from hand-written grids. Libraries such as Optuna search hyperparameters more cleverly, AutoML tools try whole pipelines for you, and researchers are building pre-trained "foundation models" for tables, such as TabPFN, that make predictions on a new small dataset without the usual training. Expect more of the search to be automated and run in the background. None of these tools can tell that your split leaks the future or that your metric ignores the real cost of a mistake. What to learn now: the discipline of this section, a clean split, cross-validation and one final test, because automated tools are only as honest as the setup you give them.

## 37.15 Imbalanced data

Many of the problems that matter most are imbalanced: scams, fraud, disease, device theft, donors who respond. The positive class is rare, so a model can look accurate while ignoring it.

### What to do, in order of preference

1. **Use the right metric.** Precision, recall, F1, PR-AUC, precision at k. Never accuracy alone. (Section 37.11.)
2. **Use stratified splits.** `stratify=y` and `StratifiedKFold`.
3. **Move the threshold.** Choose it on validation data to meet your recall or precision target.
4. **Weight the classes.** Tell the model that mistakes on the rare class cost more.
5. **Resample.** Oversample the minority class or undersample the majority, on the training folds only.
6. **Get more positive examples.** Often the best fix of all, for example asking ScamShield users to report scams.

### Class weights

Most scikit-learn classifiers accept `class_weight="balanced"`, which weights each class inversely to its frequency. With 10% positives, each positive counts about nine times as much as each negative in the loss.

```python
balanced = Pipeline([
    ("prep", prep),
    ("model", LogisticRegression(max_iter=1000, class_weight="balanced")),
])
balanced.fit(X_train, y_train)

pred_b = balanced.predict(X_test)
print(precision_score(y_test, pred_b), recall_score(y_test, pred_b))   # 0.213 0.663
print(roc_auc_score(y_test, balanced.predict_proba(X_test)[:, 1]))      # 0.763 (unchanged)
```

Recall at the default threshold jumped from 0.067 to 0.663. But look closely: ROC-AUC did not change at all. The **ranking** of donors is the same; class weights mostly shifted the probabilities upwards, which moved the effective threshold. The average predicted probability is now 0.39, while the true response rate is 0.10, so the probabilities are no longer honest.

> **Difference:** **Class weights vs moving the threshold.** For a linear model, both mainly change **where** the cut-off falls, so they often reach similar precision-recall trade-offs. **Moving the threshold** keeps the predicted probabilities **calibrated** (a 0.3 really means about 30%), which matters when you display a probability or combine it with costs. **Class weights** change the training itself and help more when the model would otherwise ignore the rare class entirely, as trees and boosting sometimes do. Try threshold tuning first, then weights, and compare on PR-AUC.

> **Common mistake:** Oversampling **before** splitting. If you duplicate or synthesise minority rows (for example with SMOTE from the `imbalanced-learn` library) and then split, copies of the same example land in both the training and test sets, and your scores become fiction. Resample only inside the training fold, using `imblearn.pipeline.Pipeline` so it happens automatically during cross-validation.

### Choosing a threshold for a target recall

```python
import numpy as np
from sklearn.metrics import precision_recall_curve


def threshold_for_recall(y_true, proba, target_recall: float) -> float:
    """Highest threshold that still reaches the target recall (on validation data)."""
    precision, recall, thresholds = precision_recall_curve(y_true, proba)
    # recall has one more element than thresholds; drop the last point
    ok = np.where(recall[:-1] >= target_recall)[0]
    return float(thresholds[ok[-1]]) if len(ok) else float(thresholds[0])
```

Call it with **validation** probabilities, never test probabilities, then freeze the threshold and report test precision and recall at that threshold. Section 37.18 uses it for ScamShield.

> **Real-world example:** **NOX** might raise a "possible tampering" alert when a device's GPS jumps or its case opens. Real tampering is very rare. With weighted classes and a threshold chosen for 90% recall, the monitoring team might see a few false alarms each night. If that becomes dozens, they will start ignoring alerts, so agree with the client on an alert budget ("at most 5 false alarms per 1,000 devices per day") and choose the threshold that fits it.

> **In one line:** With rare positives, measure with precision, recall and PR-AUC, stratify every split, tune the threshold on validation data, and use class weights or resampling only inside the training folds.

## 37.16 scikit-learn pipelines and ColumnTransformer

You have already used `Pipeline` and `ColumnTransformer` several times in this chapter, reading them as "do these steps in order". This section explains what they really do and why every serious scikit-learn project is built around them.

> **The problem it solved:** Early scikit-learn code was a chain of loose objects: fit an imputer, transform, fit a scaler, transform, fit a vectoriser, transform, fit a model. Every step had to be repeated in exactly the same order on the validation set, the test set and in production, and every repetition was a chance to call `fit` where you meant `transform`. That is how most train-test contamination happened. `Pipeline` bundled the steps into one estimator with a single `fit` and `predict`. Mixed tables (numbers, categories, text in one DataFrame) were still awkward, because each kind of column needs different steps, so scikit-learn added `ColumnTransformer` in version 0.20 (2018) to send each group of columns through its own steps and join the results.

> **Analogy:** A pipeline is a factory production line. Raw material (a DataFrame) goes in at one end; each station (imputer, scaler, encoder) does one job; the last station (the model) produces the finished product (a prediction). A `ColumnTransformer` is the sorting area at the start of the line: metal parts go to the welding station, wooden parts to the sanding station, and everything is reassembled before the final station.

### What a pipeline does on `fit` and `predict`

```text
pipe.fit(X_train, y_train)

  X_train ─▶ step 1: fit_transform ─▶ step 2: fit_transform ─▶ model: fit
             (learns medians)         (learns means, stds)     (learns weights)

pipe.predict(X_new)

  X_new ───▶ step 1: transform ─────▶ step 2: transform ──────▶ model: predict
             (uses TRAIN medians)     (uses TRAIN means, stds)
```

Every step except the last must be a **transformer** (it has `fit` and `transform`). The last step can be anything: a model, or another transformer. The whole pipeline then behaves like one model, so you can pass it to `cross_val_score`, `GridSearchCV` or `joblib.dump`, and the preprocessing is refitted correctly inside every fold.

### A complete BloodBridge pipeline

Here is the donor-response model from section 37.10, rebuilt the professional way. It handles missing values, scales numbers, one-hot encodes the blood group and creates the `is_night` feature inside the pipeline, so the raw columns from the database are all it needs.

```python
# src/donor_pipeline.py
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


class NightFlag(BaseEstimator, TransformerMixin):
    """Adds is_night (1 between `start` and `end` o'clock) and drops the raw hour."""

    def __init__(self, start: int = 23, end: int = 7):
        self.start = start            # store hyperparameters exactly as given, nothing else
        self.end = end

    def fit(self, X, y=None):
        return self                   # nothing to learn; fit must still return self

    def transform(self, X):
        X = X.copy()                  # never modify the caller's DataFrame
        hour = X["request_hour"]
        X["is_night"] = ((hour >= self.start) | (hour < self.end)).astype(int)
        return X.drop(columns=["request_hour"])


donors = pd.read_csv("data/raw/bloodbridge_responses.csv")
X, y = donors.drop(columns=["responded"]), donors["responded"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42
)

numeric = ["distance_km", "days_since_donation", "past_response_rate", "is_night"]
num_pipe = Pipeline([
    ("impute", SimpleImputer(strategy="median")),     # a pipeline inside a pipeline
    ("scale", StandardScaler()),
])
cat_pipe = Pipeline([
    ("impute", SimpleImputer(strategy="most_frequent")),
    ("onehot", OneHotEncoder(handle_unknown="ignore")),
])
prep = ColumnTransformer(
    [("num", num_pipe, numeric), ("cat", cat_pipe, ["blood_group"])],
    remainder="drop",                                 # any other column is ignored
)
clf = Pipeline([
    ("night", NightFlag()),
    ("prep", prep),
    ("model", LogisticRegression(max_iter=1000)),
])
clf.fit(X_train, y_train)

new_request = pd.DataFrame([{
    "distance_km": 1.2, "days_since_donation": 200, "past_response_rate": 0.8,
    "request_hour": 14, "blood_group": "O+",
}])
print(clf.predict_proba(new_request).round(3))       # [[0.171 0.829]]
```

The tree of objects looks like this:

```text
clf  (Pipeline)
├── "night"  NightFlag                    request_hour → is_night
├── "prep"   ColumnTransformer
│            ├── "num"  Pipeline          4 numeric columns
│            │          ├── "impute"  SimpleImputer(median)
│            │          └── "scale"   StandardScaler
│            └── "cat"  Pipeline          blood_group
│                       ├── "impute"  SimpleImputer(most_frequent)
│                       └── "onehot"  OneHotEncoder
└── "model"  LogisticRegression
```

### Looking inside a fitted pipeline

```python
clf.named_steps["model"].coef_            # reach any step by its name
clf["prep"]                               # the same, with square brackets
clf[:-1].transform(X_test.head(2))        # every step except the model: see the features
clf["prep"].get_feature_names_out()       # names of the columns the model receives
```

```text
['num__distance_km' 'num__days_since_donation' 'num__past_response_rate'
 'num__is_night' 'cat__blood_group_A+' 'cat__blood_group_A-'
 'cat__blood_group_AB+' 'cat__blood_group_AB-' 'cat__blood_group_B+'
 'cat__blood_group_B-' 'cat__blood_group_O+' 'cat__blood_group_O-']
```

The `num__` and `cat__` prefixes come from the names you gave the `ColumnTransformer` parts. They make it easy to match each learned weight to its feature.

> **Tip:** By default transformers return NumPy arrays, which lose the column names. Call `.set_output(transform="pandas")` on a transformer or a pipeline to get DataFrames with proper column names instead, which makes debugging much easier. It needs every step to produce dense output, so set `OneHotEncoder(sparse_output=False)` when you use it.

### Tuning any step with double underscores

Every hyperparameter of every step is reachable by joining the step names with `__` (two underscores). This lets one grid search tune the preprocessing and the model together, with no leakage, because the whole pipeline is refitted in each fold.

```python
from sklearn.model_selection import GridSearchCV, StratifiedKFold

grid = GridSearchCV(
    clf,
    param_grid={
        "night__start": [22, 23],                          # our own transformer
        "prep__num__impute__strategy": ["mean", "median"], # deep inside the tree
        "model__C": [0.1, 1],
    },
    cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42),
    scoring="average_precision",
)
grid.fit(X_train, y_train)
print(grid.best_params_)
# {'model__C': 0.1, 'night__start': 23, 'prep__num__impute__strategy': 'mean'}
```

### Selecting columns and simple transforms

| Tool | What it does | Example |
|---|---|---|
| A list of names | Select those columns | `("num", StandardScaler(), ["distance_km"])` |
| One name as a string | Select one column as 1-D | `("text", TfidfVectorizer(), "body")` (text vectorisers need 1-D) |
| `make_column_selector(dtype_include="number")` | Select by type | All numeric columns, whatever they are called |
| `remainder="drop"` | Ignore unlisted columns (the default) | Safe: new columns in the export are not used by surprise |
| `remainder="passthrough"` | Keep unlisted columns unchanged | Columns that are already clean numbers |
| `"drop"` as a transformer | Explicitly remove listed columns | `("ids", "drop", ["donor_id"])` |
| `FunctionTransformer(np.log1p)` | Apply a stateless function | Log of a skewed count column |

> **Difference:** **`Pipeline` vs `make_pipeline`.** `Pipeline([("scale", StandardScaler()), ("model", LogisticRegression())])` lets you **choose the step names**. `make_pipeline(StandardScaler(), LogisticRegression())` names the steps automatically after the lowercased class names (`standardscaler`, `logisticregression`). Use `make_pipeline` for quick experiments and `Pipeline` with short, clear names for code you will tune, inspect and deploy. `ColumnTransformer` and `make_column_transformer` differ in the same way.

> **Difference:** **`ColumnTransformer` vs `FeatureUnion`.** A **`ColumnTransformer`** sends **different columns** to different transformers (numbers to a scaler, categories to an encoder) and joins the results side by side. A **`FeatureUnion`** sends **the same input** to several transformers and joins their outputs side by side. In section 37.18 a `FeatureUnion` turns each message into word TF-IDF features *and* character TF-IDF features from the same text.

### Rules for writing your own transformer

A custom transformer such as `NightFlag` works anywhere a built-in one does, as long as it follows scikit-learn's conventions:

- Inherit from `BaseEstimator` (which gives you `get_params` and `set_params`, needed for tuning and cloning) and `TransformerMixin` (which gives you `fit_transform`).
- In `__init__`, only store the arguments, with the same names, and do no work. Grid search sets parameters through these names.
- In `fit`, learn from the data and store what you learned in attributes ending with `_` (for example `self.medians_`). Return `self`.
- In `transform`, use only what `fit` learned. Never look at `y` or at statistics of the current batch.
- Define the class in a normal module (such as `src/donor_pipeline.py`), never in a notebook or in the `__main__` script, or the saved model cannot be loaded later (section 37.19).

> **Common mistake:** Computing a statistic inside `transform`, for example `X["distance_km"] - X["distance_km"].mean()`. During training this uses the training mean, but in production it uses the mean of whatever arrives in that request, which for a single row is the row itself, so the feature is always 0. Anything learned from data belongs in `fit`; `transform` must give the same answer for a row whether it arrives alone or in a batch of a thousand.

> **Common mistake:** Calling `fit` or `fit_transform` on new data in production. A fitted pipeline is frozen knowledge from the training data. In the API you only ever call `predict` or `predict_proba`. If you find yourself fitting at request time, the vocabulary, scaler and weights change with every request and the model's behaviour becomes random.

> **In one line:** A `Pipeline` chains preprocessing and a model into one object that is fitted only on training data and applied identically everywhere; a `ColumnTransformer` gives each kind of column its own steps.

## 37.17 Unsupervised learning: k-means clustering and PCA

Everything so far was supervised: we had labels. Often you have none. Pillpoint knows what each pharmacy sells, but nobody has labelled the pharmacies as "hospital-side" or "residential". **Unsupervised learning** finds structure without labels. The two most useful classic methods are **k-means** (find groups) and **PCA** (find a smaller set of directions that keeps most of the information).

### k-means clustering

**k-means** splits the rows into `k` groups (**clusters**) so that each row is close to the centre (**centroid**) of its own group. You choose `k`; the algorithm finds the groups.

```text
1. Place k centroids (k-means++ spreads them out sensibly)
2. Assign every point to its nearest centroid
3. Move each centroid to the mean of the points assigned to it
4. Repeat 2 and 3 until the assignments stop changing

   start                 after a few rounds
    ○  ○      ●           ○  ○      ●
  ○  ✚ ○    ●  ●        ○ ○✚ ○    ●  ✚ ●      ✚ = centroid
    ○      ✚   ●           ○        ●  ●
       △ △  ✚              △ △
      △  △ △              △ ✚ △ △
```

> **The problem it solved:** At Bell Labs in 1957, Stuart Lloyd needed to choose a small set of signal levels to represent a continuous signal for transmission (a problem called quantisation), and he invented the "assign, then move to the mean" loop to do it. His report was only formally published in 1982. James MacQueen gave the method the name "k-means" in 1967. It remains the first clustering method everyone tries because it is simple, fast and easy to explain.

Pillpoint wants to know what kinds of pharmacies it has, to recommend different stock to each kind. Each pharmacy is described by five numbers:

```python
# src/cluster_pharmacies.py
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
centres = np.array([                     # three hidden kinds of pharmacy
    # daily_units, night_share, chronic_share, kids_share, weekend_lift
    [420, 0.35, 0.55, 0.10, 0.95],       # next to a hospital
    [180, 0.08, 0.40, 0.30, 1.20],       # residential street
    [300, 0.15, 0.20, 0.15, 1.45],       # busy market
])
spread = np.array([60, 0.05, 0.07, 0.05, 0.10])
kind = rng.integers(0, 3, 150)           # we pretend not to know this
cols = ["daily_units", "night_share", "chronic_share", "kids_share", "weekend_lift"]
pharm = pd.DataFrame((centres[kind] + rng.normal(0, 1, (150, 5)) * spread).round(2),
                     columns=cols)

# Try several values of k and compare two scores
for k in range(2, 8):
    km = make_pipeline(StandardScaler(), KMeans(n_clusters=k, n_init=10, random_state=42))
    labels = km.fit_predict(pharm)
    sil = silhouette_score(km[0].transform(pharm), labels)
    print(k, round(km[-1].inertia_, 1), round(sil, 3))
```

```text
 k   inertia   silhouette
 2    360.6      0.503
 3    162.6      0.557      ← big drop in inertia stops here; best silhouette
 4    147.1      0.441
 5    135.2      0.318
 6    124.7      0.199
 7    117.7      0.192
```

**Inertia** is the total squared distance from each point to its centroid. It always falls as `k` grows (with `k` equal to the number of rows it is 0), so you look for the **elbow**, where adding clusters stops helping much. The **silhouette score** (from -1 to 1) compares how close each point is to its own cluster with how close it is to the next nearest one; higher is better. Both point to `k = 3`, which matches the three hidden kinds.

```python
km = make_pipeline(StandardScaler(), KMeans(n_clusters=3, n_init=10, random_state=42))
pharm["cluster"] = km.fit_predict(pharm[cols])
print(pharm.groupby("cluster")[cols].mean().round(2))
```

```text
         daily_units  night_share  chronic_share  kids_share  weekend_lift
cluster
0             161.59         0.09           0.41        0.29          1.20
1             405.60         0.36           0.53        0.09          0.96
2             297.92         0.16           0.19        0.15          1.46
```

The algorithm does not name the clusters; you do, by reading their averages. Cluster 1 sells a lot at night and many chronic medicines: hospital-side. Cluster 0 sells many children's medicines: residential. Cluster 2 jumps at weekends: market.

> **Real-world example:** In **Pillpoint**, these clusters can drive a "recommended stock" screen: hospital-side pharmacies are reminded to keep insulin and night stock, residential ones children's syrups. Clusters can also become a feature for the supervised sales model of section 37.8, since "kind of pharmacy" may explain sales better than area alone.

> **Common mistake:** Running k-means on unscaled data. k-means uses distances, so `daily_units` (hundreds) completely drowns `night_share` (0 to 1), and the clusters simply become "low sales, medium sales, high sales". Always put a `StandardScaler` before `KMeans`, as above.

> **Difference:** **Clustering vs classification.** **Classification** learns from labelled examples to predict a known set of classes, and you can measure it with precision and recall. **Clustering** invents groups from unlabelled data; there is no right answer to check against, so you judge it with internal scores (silhouette) and, more importantly, by whether the groups are useful to people. Clustering is often a first step that later produces labels for classification.

k-means assumes roughly round clusters of similar size and puts every point in some cluster. For odd shapes or to find outliers, `DBSCAN` and `HDBSCAN` (in `sklearn.cluster`) group points by density and can mark points as noise, which suits things like finding unusual NOX GPS readings.

### PCA: principal component analysis

**PCA** finds new axes, called **principal components**, along which the data varies the most. The first component is the direction with the largest spread, the second is the next largest at right angles to the first, and so on. Keeping only the first few components compresses many columns into a few while keeping most of the information.

```text
 chronic_share                         PC1 = direction of most spread
      ▲            • •                 PC2 = at right angles to PC1
      │         • •• •  ↗ PC1
      │       • •••• •                 project every point onto PC1:
      │     •• ••• •                   one number per pharmacy instead
      │   • •• •      ↖ PC2            of two, losing little information
      │  • •
      └─────────────────────▶ daily_units
```

> **The problem it solved:** In 1901, Karl Pearson described how to find "lines and planes of closest fit to systems of points in space", and in 1933 Harold Hotelling developed the same idea as principal components, to summarise many correlated psychological test scores with a few underlying factors. Today PCA is used to plot high-dimensional data, compress features and remove noise.

```python
from sklearn.decomposition import PCA

pca = make_pipeline(StandardScaler(), PCA(n_components=2))   # always scale first
xy = pca.fit_transform(pharm[cols])                          # 150 rows × 2 columns
print(pca[-1].explained_variance_ratio_.round(3))            # [0.561 0.306]

# Or: keep as many components as needed for 95% of the variance
full = make_pipeline(StandardScaler(), PCA(n_components=0.95)).fit(pharm[cols])
print(full[-1].n_components_)                                # 4
```

Two components keep 86.7% of the variation in five columns, so a scatter plot of `xy` coloured by cluster shows the three groups clearly on a flat screen. `pca[-1].components_` shows how much each original column contributes to each component, which is how you give a component a meaning ("PC1 is mostly busy and night-heavy").

> **Difference:** **PCA vs feature selection.** **Feature selection** keeps some of the original columns and drops others, so the result is still readable ("we use distance and past rate"). **PCA** creates **new** columns that are mixtures of all the original ones, so it keeps more information in fewer columns but each new column is harder to explain. Use selection when you need to explain the model, PCA when you need compression or a 2-D picture.

> **Tip:** PCA needs dense data. For a sparse TF-IDF matrix of messages, use `TruncatedSVD` from `sklearn.decomposition`, which does the same kind of compression without converting 30,000 mostly-zero columns into a huge dense table. For pictures of embeddings (Chapter 41), people also use t-SNE or UMAP, which are better at showing clusters but should only be used for plotting, not as model features.

> **In one line:** k-means finds `k` groups of similar rows without labels, PCA compresses many correlated columns into a few directions of greatest variation, and both need scaled features.

## 37.18 Putting it all together: a scam SMS classifier for ScamShield AI

Now you will build the model this chapter has been working towards: a classifier that reads an SMS in English, Urdu or Roman Urdu and returns the probability that it is a scam. It uses **TF-IDF** features and **logistic regression**: cheap, fast, explainable, and strong enough to be the **baseline** that every later ScamShield model (LLM prompts in Chapter 40, embeddings in Chapter 41, fine-tuning in Chapter 43) must beat.

### The plan

Following the workflow of section 37.2:

| Step | Decision for ScamShield |
|---|---|
| Problem | Binary classification: `label = 1` (scam) or `0` (safe), from the message text only |
| Data | Messages reported by users and checked by a reviewer, plus public data |
| Metric | **Recall** on scams of at least 95%, with **precision** of at least 90%; PR-AUC to compare models |
| Baseline | "Always safe" (a dummy), then Naive Bayes |
| Model | Word and character TF-IDF, logistic regression with balanced class weights |
| Threshold | Chosen on cross-validated training predictions, never on the test set |
| Deploy | Saved with joblib, served by FastAPI, called by the Flutter app |

The files from section 37.3 grow by a few:

```text
scamshield-ml/
├── pyproject.toml
├── data/raw/sms.csv            # text,label  (created by scripts/make_sms.py)
├── scripts/make_sms.py         # practice dataset generator
├── src/
│   ├── __init__.py             # makes `src` an importable package
│   ├── text.py                 # normalise(): shared by training AND the API
│   └── train_scam.py           # train, choose threshold, test once, save
├── models/
│   ├── scam_clf.joblib         # the fitted pipeline
│   └── scam_clf.json           # model card: version, threshold, metrics, hash
├── api/main.py                 # FastAPI service (section 37.20)
└── tests/test_api.py           # pytest checks for the service
```

### The data, and why Pakistani SMS is hard

The best-known public dataset is the **SMS Spam Collection**: about 5,500 English messages labelled "spam" or "ham" (not spam), available from the UCI Machine Learning Repository and Kaggle. It is excellent practice, but ScamShield users receive messages like these:

```text
Aap ka HBL account band ho gaya hai. Foran OTP bhejain     Roman Urdu
آپ کا انعام 50,000 روپے نکلا ہے۔ فوراً رابطہ کریں           Urdu script
Mubarak ho! آپ کا انعام nikla hai, call 0315xxxxxxx       mixed scripts
URGENT: your JazzCash wallet will be suspended            English
```

Three things make this harder than English spam:

- **Two scripts.** Urdu can be written in Urdu script or in Latin letters (Roman Urdu), and one message can mix both.
- **No standard spelling in Roman Urdu.** "Bhejain", "bhejen", "bhejein" and "bhej do" all mean "send". "Account" appears as "acount", "akaunt" and "a/c". A word-level model sees each spelling as a different, unrelated word.
- **Code-switching.** People switch between English and Urdu mid-sentence ("aap ka account blocked hai, verify now").

For a real ScamShield dataset you would export reviewed reports from the app's database (with phone numbers and names removed, section 37.3) and add translated or locally collected examples. So that the code in this section runs on your machine, this script generates 4,000 realistic practice messages from parts, with spelling variants, scams that copy the wording of genuine messages, genuine bank alerts that sound alarming, and 1% wrong labels, because real reviewers make mistakes too.

```python
# scripts/make_sms.py: create a practice dataset of labelled SMS messages
from pathlib import Path

import numpy as np
import pandas as pd

rng = np.random.default_rng(42)
Path("data/raw").mkdir(parents=True, exist_ok=True)

BANKS = ["HBL", "Meezan", "UBL", "JazzCash", "Easypaisa", "MCB", "Allied"]
NAMES = ["Ali", "Sana", "Ahmed", "Ayesha", "Bilal", "Fatima", "Usman", "Hina"]
AMOUNTS = ["5,000", "25,000", "50,000", "1,00,000", "2,50,000", "15,000"]

# A message is built from parts, so there are thousands of combinations
SCAM_HOOKS = [
    "your {bank} account is blocked", "aap ka {bank} account band ho gaya hai",
    "you won Rs {amt} in a lucky draw", "mubarak ho aap ka inaam Rs {amt} nikla hai",
    "your parcel is held at customs", "BISP ki taraf se aap ko Rs {amt} milen ge",
    "unusual login detected on your {bank} wallet", "aap ki SIM band hone wali hai",
    "work from home and earn Rs {amt} weekly", "main naye number se baat kar raha hoon",
    "{name} main mushkil mein hoon please Rs {amt} bhej do", "your {bank} bill is unpaid",
    "آپ کا {bank} اکاؤنٹ بند کر دیا گیا ہے", "آپ کا انعام {amt} روپے نکلا ہے",
]
SCAM_ACTIONS = [
    "share the OTP now", "foran OTP bhejain", "verify at {link}", "click {link}",
    "pay the fee at {link}", "call 03{n9} to claim", "fee jama karwain",
    "send your CNIC and PIN", "{amt} Easypaisa kar dein jaldi",
    "تصدیق کے لیے کوڈ بھیجیں", "warna paisay zabt ho jayen ge", "confirm your PIN at {link}",
]
SAFE_HOOKS = [
    "your {bank} OTP is {n4}", "Rs {amt} has been credited to your {bank} account",
    "kal meeting 3 baje hai", "main 10 minute mein ghar pohanch raha hoon",
    "please call me when free", "your Daraz order has been shipped",
    "your {bank} card bill of Rs {amt} is due on 25th", "kal university band hai",
    "آج شام کھانے پر آ جانا", "{name} ki shaadi ki date fix ho gayi hai",
    "your Careem ride is arriving", "a BloodBridge donor accepted your request",
    "your {bank} account statement is ready", "salary aa gayi hai, kal market chalein",
    "click the link in the {bank} app to view your bill", "please verify your email for Daraz",
    "aap ka parcel kal deliver ho jaye ga", "mubarak ho {name} ka result aa gaya",
]
SAFE_ENDINGS = [
    "", "do not share it with anyone", "thanks", "time pe aa jana", "Allah hafiz",
    "open the app for details", "track it at daraz.pk", "امی نے بلایا ہے",
    "call our official helpline if this was not you", "ok?", "jazakAllah",
]
GREETINGS = ["", "", "Dear customer,", "Assalam o alaikum,", "{name},", "URGENT:", "Hi"]

# Roman Urdu has no standard spelling: the same word is written many ways
VARIANTS = {
    "bhejain": ["bhejen", "bhejein", "bhej do"], "foran": ["fauran", "foren", "jaldi"],
    "inaam": ["inam", "inaaam", "enaam"], "account": ["acount", "a/c", "akaunt"],
    "mubarak": ["mubarik", "mubaarak", "mbrk"], "nikla": ["nikala", "nikli"],
    "verify": ["verfy", "varify"], "click": ["clik", "klik"],
    "aap": ["ap", "aapka"], "kal": ["kl", "kall"], "please": ["plz", "pls"],
}


def fill(text: str) -> str:
    bank = str(rng.choice(BANKS))
    link = str(rng.choice(["bit.ly/{b}-pk", "www.{b}-verify.info", "http://{b}.gift-pk.co"]))
    return text.format(
        bank=bank, name=rng.choice(NAMES), amt=rng.choice(AMOUNTS),
        link=link.format(b=bank.lower()),
        n9="".join(rng.choice(list("0123456789"), 9)),
        n4="".join(rng.choice(list("0123456789"), 4)),
    )


def respell(text: str) -> str:
    words = text.split()
    for i, w in enumerate(words):
        if w.lower() in VARIANTS and rng.random() < 0.4:
            words[i] = str(rng.choice(VARIANTS[w.lower()]))
    return " ".join(words)


def message(hooks, endings) -> str:
    parts = [rng.choice(GREETINGS), rng.choice(hooks), rng.choice(endings)]
    text = respell(fill(" ".join(p for p in parts if p)))
    if rng.random() < 0.3:                              # random casing, like real SMS
        text = text.lower() if rng.random() < 0.7 else text.upper()
    return text


rows = [(message(SCAM_HOOKS, SCAM_ACTIONS), 1) for _ in range(680)]
rows += [(message(SAFE_HOOKS, SCAM_ACTIONS), 1) for _ in range(120)]    # scams copying real
rows += [(message(SAFE_HOOKS, SAFE_ENDINGS), 0) for _ in range(3000)]
rows += [(message(SCAM_HOOKS[6:7], SAFE_ENDINGS), 0) for _ in range(200)]  # real bank alerts
df = pd.DataFrame(rows, columns=["text", "label"])
flip = rng.random(len(df)) < 0.01                       # 1% wrong labels, like real reviewers
df.loc[flip, "label"] = 1 - df.loc[flip, "label"]
df.sample(frac=1, random_state=42).to_csv("data/raw/sms.csv", index=False)
print(df.shape, df["text"].duplicated().sum(), round(df["label"].mean(), 3))
```

```bash
python scripts/make_sms.py
# (4000, 2) 639 0.204
```

639 messages are exact duplicates of other messages. Real data has the same problem, because scammers send one message to thousands of people and many users report it. If copies land in both the training and test sets, the test set measures memory (section 37.7), so the training script removes them first. That leaves 3,361 unique messages, 23.7% of them scams.

> **Note:** A template generator is much easier than real life. The numbers you get below will be higher than a real ScamShield model would achieve on messages from real users, where new scam stories appear every month. The *method* is exactly the same; only the scores are optimistic.

### Normalising the text

Links, phone numbers and amounts are strong scam signals, but every one is different: `bit.ly/hbl-pk`, `www.ubl-verify.info`, `0315 4173802`. As separate words they are rare and get thrown away by `min_df=2`. Replacing each kind with one placeholder word turns thousands of rare tokens into three very common, very informative ones.

```python
# src/text.py: text clean-up shared by training and the API
import re

URL_RE = re.compile(r"(https?://\S+|www\.\S+|\b[\w-]+\.(?:ly|co|info|com|pk)\S*)", re.I)
PHONE_RE = re.compile(r"(\+92|0)3\d{2}[- ]?\d{7}")        # Pakistani mobile numbers
NUMBER_RE = re.compile(r"\d[\d,]*")                       # 5,000 and 2,50,000 included


def normalise(text: str) -> str:
    """Lowercase and replace links, phone numbers and amounts with placeholder words."""
    text = text.lower()
    text = URL_RE.sub(" urltoken ", text)        # every link looks the same to the model
    text = PHONE_RE.sub(" phonetoken ", text)    # every mobile number looks the same
    text = NUMBER_RE.sub(" numtoken ", text)     # 5,000 and 50,000 become one word
    return re.sub(r"\s+", " ", text).strip()
```

```python
from src.text import normalise

normalise("URGENT: HBL a/c blocked! Visit bit.ly/hbl-pk or call 0315 4173802, fee Rs 5,000")
# 'urgent: hbl a/c blocked! visit urltoken or call phonetoken , fee rs numtoken'
```

The function lives in its own module, `src/text.py`, for two reasons. The API must apply exactly the same clean-up as training, and a saved pipeline that uses a function can only be loaded where that function can be imported by the same name (section 37.19).

> **Common mistake:** Cleaning text one way in the training notebook and another way in the API, for example removing punctuation in training but not in production. The model then sees inputs in production that look nothing like its training data, and accuracy drops without any error message. Put the clean-up **inside** the pipeline (here as the vectoriser's `preprocessor`), so it is saved with the model and cannot drift.

### Character n-grams for Roman Urdu

A **character n-gram** is a sequence of `n` characters. Instead of treating "account" as one token, the model also sees its pieces. Different spellings of the same word share many pieces:

```text
analyzer="char_wb", ngram_range=(2, 5): pieces inside word boundaries,
with a space added at each end of the word

" account "   →  " a", "ac", "cc", "co", "ou", "un", "nt", "t ",
                 " ac", "acc", "cco", "cou", "oun", "unt", "nt ", ...
" acount "    →  " a", "ac", "co", "ou", "un", "nt", "t ",
                 " ac", "aco", "cou", "oun", "unt", "nt ", ...

shared pieces: " a", "ac", "co", "ou", "un", "nt", "t ", " ac", "cou",
               "oun", "unt", "nt ", "ount", "unt ", ...
```

A spelling the model has never seen still shares most of its pieces with spellings it has seen, so it still gets most of their weight. Character n-grams also help with Urdu script, where the spaces between word parts are often typed inconsistently, because a missing or extra space changes only a few character pieces but turns one whole word into a different one.

> **Difference:** **`analyzer="word"` vs `"char"` vs `"char_wb"`.** **`word`** (the default) splits on word boundaries and counts whole words and word pairs; it captures phrases like "share otp". **`char`** takes character n-grams across the whole text, including across spaces, so "otp now" gives "p n"; it produces many more features. **`char_wb`** takes character n-grams only inside words, padded with spaces; it is usually the best choice for misspellings. Combining **word** and **char_wb** features in a `FeatureUnion` gives you phrases *and* robustness to spelling.

### Comparing candidate models with cross-validation

Before writing the final script, compare candidates with 5-fold cross-validation on the training set only (section 37.14). All text models use `normalise` as their preprocessor.

```python
# notebooks/02-experiments.ipynb (one cell)
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_validate
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

from src.text import normalise
from src.train_scam import build_pipeline         # the final candidate, shown below

# X_train, y_train: after the same deduplication and split as in src/train_scam.py

words = TfidfVectorizer(
    preprocessor=normalise, ngram_range=(1, 2), min_df=2, sublinear_tf=True
)
candidates = {
    "always safe (dummy)": make_pipeline(CountVectorizer(), DummyClassifier(strategy="prior")),
    "naive bayes, words": make_pipeline(
        CountVectorizer(preprocessor=normalise), MultinomialNB()
    ),
    "logreg, words": make_pipeline(
        words, LogisticRegression(max_iter=1000, class_weight="balanced")
    ),
    "logreg, words+chars": build_pipeline(),
}
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
for name, model in candidates.items():
    r = cross_validate(model, X_train, y_train, cv=cv,
                       scoring=["average_precision", "recall", "precision"])
    print(name, r["test_average_precision"].mean().round(3),
          r["test_recall"].mean().round(3), r["test_precision"].mean().round(3))
```

```text
model                     PR-AUC          recall   precision   fit time
always safe (dummy)       0.237 ± 0.001    0.000     0.000      0.02 s
naive bayes, words        0.954 ± 0.014    0.912     0.983      0.04 s
logreg, words             0.962 ± 0.013    0.965     0.984      0.10 s
logreg, chars             0.965 ± 0.013    0.969     0.983      0.29 s
logreg, words+chars       0.962 ± 0.014    0.972     0.984      0.35 s
linear SVM, words+chars   0.961 ± 0.016    0.973     0.983      0.38 s
```

The full notebook also tries character features alone and a linear SVM (`LinearSVC`) on words and characters. Recall and precision here use the default 0.5 threshold. Read this table carefully. The dummy's PR-AUC of 0.237 is simply the scam share: the floor. Every real model is far above it. Naive Bayes is a fine first baseline but misses more scams. The three logistic regression variants and the linear SVM are all within one standard deviation of each other on PR-AUC, so on this data they are a **tie**. We choose **words + characters** because it has the best recall at the default threshold and, more importantly, because it handles spellings that are not in the training data, which the next test shows. Cross-validation scores alone cannot show that, because the folds contain the same spelling variants as the training data.

```text
message (none of these are in the dataset)        words only   words+chars
Mubaarak ho! ap ka enaam 50,000 nikala hai,          0.91          0.96
  fauran fee jama karwain
ap ka akount blok ho gya, otp bhejo                  0.70          0.85
Ammi kl subah 8 baje nikalna hai                     0.26          0.33
Your HBL OTP is 4471. Do not share it with anyone    0.06          0.05
Congrats! Ur number won a prize, claim now at        0.98          0.99
  hbl-gift.co
```

"akount" and "blok" never appear in the training data. The word model only has "ap", "ka" and "otp" to go on; the character model recognises "akount" as close to "account" and "acount", and "blok" as close to "blocked". The genuine OTP message stays safe in both, because "otp is" and "do not share it" are strong safe signals.

### The training script

```python
# src/train_scam.py: train, evaluate and save the ScamShield baseline classifier
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score, classification_report, confusion_matrix,
    precision_recall_curve, precision_score, recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

from src.text import normalise

TARGET_RECALL = 0.95          # product decision: catch at least 95% of scams
MIN_PRECISION = 0.90          # ... while at least 9 in 10 warnings are real scams
MODEL_VERSION = "scam-tfidf-lr-" + datetime.now(timezone.utc).strftime("%Y%m%d-%H%M")


def build_pipeline() -> Pipeline:
    words = TfidfVectorizer(
        preprocessor=normalise,       # our clean-up replaces the default lowercasing
        ngram_range=(1, 2),           # single words and pairs: "share otp", "account blocked"
        min_df=2,                     # ignore words seen in only one training message
        sublinear_tf=True,            # 1 + log(count): repeating a word helps less and less
    )
    chars = TfidfVectorizer(
        preprocessor=normalise,
        analyzer="char_wb",           # character n-grams inside word boundaries
        ngram_range=(2, 5),           # "ac", "acc", "acco", "accou" survive misspellings
        min_df=2,
        sublinear_tf=True,
    )
    return Pipeline([
        ("features", FeatureUnion([("word", words), ("char", chars)])),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])


def choose_threshold(y_true, proba) -> float:
    """Among thresholds that meet both targets, pick the one with the best precision."""
    precision, recall, thresholds = precision_recall_curve(y_true, proba)
    precision, recall = precision[:-1], recall[:-1]          # align with thresholds
    ok = (recall >= TARGET_RECALL) & (precision >= MIN_PRECISION)
    if not ok.any():
        raise ValueError("No threshold meets both targets: improve the model or the data")
    best = np.flatnonzero(ok)[np.argmax(precision[ok])]
    return float(thresholds[best])


def main() -> None:
    df = pd.read_csv("data/raw/sms.csv")
    df["text"] = df["text"].astype(str).str.strip()
    df = df[df["text"] != ""].drop_duplicates("text")        # duplicates leak across splits
    print("messages:", len(df), "scam share:", round(df["label"].mean(), 3))

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["label"], test_size=0.2, stratify=df["label"], random_state=42
    )

    # 1. Out-of-fold probabilities: every training message is scored by a model
    #    that did not see it. We choose the threshold on these, not on the test set.
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof = cross_val_predict(
        build_pipeline(), X_train, y_train, cv=cv, method="predict_proba"
    )[:, 1]
    threshold = choose_threshold(y_train, oof)
    print("cv PR-AUC:", round(average_precision_score(y_train, oof), 3),
          "threshold:", round(threshold, 3))

    # 2. Fit on the whole training set, then look at the test set ONCE
    model = build_pipeline().fit(X_train, y_train)
    proba = model.predict_proba(X_test)[:, 1]
    pred = (proba >= threshold).astype(int)
    print(confusion_matrix(y_test, pred))
    print(classification_report(y_test, pred, target_names=["safe", "scam"], digits=3))

    metrics = {
        "test_pr_auc": round(average_precision_score(y_test, proba), 4),
        "test_recall": round(recall_score(y_test, pred), 4),
        "test_precision": round(precision_score(y_test, pred), 4),
    }

    # 3. Save the model and a human-readable "model card" next to it
    out = Path("models")
    out.mkdir(exist_ok=True)
    joblib.dump(model, out / "scam_clf.joblib")
    digest = hashlib.sha256((out / "scam_clf.joblib").read_bytes()).hexdigest()
    card = {
        "version": MODEL_VERSION,
        "threshold": threshold,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "sha256": digest,                     # lets the API check the file is untouched
        "sklearn_version": sklearn.__version__,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "data_file": "data/raw/sms.csv",
        "metrics": metrics,
    }
    (out / "scam_clf.json").write_text(json.dumps(card, indent=2))
    print("saved", card["version"], metrics)


if __name__ == "__main__":
    main()
```

```bash
touch src/__init__.py
python -m src.train_scam        # -m runs it as a module, so `from src.text import ...` works
```

```text
messages: 3361 scam share: 0.237
cv PR-AUC: 0.962 threshold: 0.393
[[511   2]
 [  3 157]]
              precision    recall  f1-score   support

        safe      0.994     0.996     0.995       513
        scam      0.987     0.981     0.984       160

    accuracy                          0.993       673
   macro avg      0.991     0.989     0.990       673
weighted avg      0.993     0.993     0.993       673

saved scam-tfidf-lr-20261119-1836 {'test_pr_auc': 0.9783, 'test_recall': 0.9812,
'test_precision': 0.9874}
```

The threshold came out at 0.393, below the default 0.5, which is what you expect when recall matters most. On the sealed test set the model catches 157 of 160 scams (recall 98.1%) and 157 of its 159 warnings are real scams (precision 98.7%). Both targets are met, and the test numbers are close to the cross-validated ones, so we did not overfit our choices.

> **Key idea:** The threshold was chosen on **out-of-fold** predictions from the training set. `cross_val_predict` gives every training message a probability from a model that never saw it, so these probabilities behave like validation predictions, and you do not have to give up a separate validation set. The test set was used once, at the end, only to report.

### Error analysis: read the mistakes

A score tells you how many mistakes; only reading them tells you why. List every test error with its probability:

```python
errors = pd.DataFrame({"text": X_test, "label": y_test, "p_scam": proba.round(3)})
errors = errors[(proba >= threshold) != (y_test == 1)]
print(errors.sort_values("p_scam").to_string())
```

```text
label  p_scam  text
  1    0.027   URGENT: please verfy your email for Daraz امی نے بلایا ہے
  1    0.045   Hi click the link in the Allied app to view your bill thanks
  1    0.053   salary aa gayi hai, kal market chalein jazakAllah
  0    0.696   Assalam o alaikum, unusual login detected on your Easypaisa
               wallet fauran OTP bhejein
  0    0.982   URGENT: work from home and earn Rs 5,000 weekly pay the fee at
               www.jazzcash-verify.info
```

Every one of the five "mistakes" is a **labelling mistake**. "Salary aa gayi hai, kal market chalein" is not a scam, and "pay the fee at www.jazzcash-verify.info" certainly is. These are the 1% flipped labels from the generator, and the model is right to disagree with them. In real projects this is common: once a model is decent, its most confident "errors" are often wrong labels. Send them back to a reviewer, fix the labels, and retrain.

Then look at what the model learned. Logistic regression weights are readable:

```python
clf = model.named_steps["clf"]
names = model.named_steps["features"].get_feature_names_out()
order = np.argsort(clf.coef_[0])
print("scam:", names[order[-8:]][::-1])
print("safe:", names[order[:8]])
```

```text
scam: word__urltoken  word__fee  word__now  word__the otp  word__otp now
      word__share the  word__pin  word__click urltoken
safe: word__it  word__it at  word__track it  word__track  word__ok
      word__is numtoken  word__otp is  word__thanks
```

Most of these make sense: links, fees, PINs and "share the OTP" mean scam; "OTP is 1234" (a bank telling you your code) means safe. But "track it" as the strongest safe signal is a **spurious feature**: it comes from one ending in our generator ("track it at daraz.pk"). A scammer who adds "track it" to a fake delivery message would lower the score. Real datasets have the same kind of accidental shortcuts, and reading the weights is how you find them.

> **Warning:** Scammers adapt. A word model can be fooled by spelling tricks ("0TP" with a zero, "O.T.P"), by putting the text in an image, or by copying genuine bank wording. Character n-grams help with the first, but no classifier trained on last month's messages is ready for next month's new story. Treat the model as one layer of protection, keep collecting user reports, and retrain regularly (section 37.21).

> **In one line:** Deduplicate, split, normalise, combine word and character TF-IDF, compare with cross-validation, choose the threshold on out-of-fold predictions, test once, and read the mistakes.

> **Looking ahead:** Labelling thousands of SMS messages by hand is slow, so teams increasingly ask an LLM to label or generate training examples and then train a small, cheap classifier like this one on the result. Expect this pattern, a large model teaching a small one, to become common for text tasks in languages like Roman Urdu where labelled data is scarce. LLM labels contain mistakes and biases of their own, and a model trained on them can learn those errors with high confidence. What to learn now: keep a test set labelled by careful humans, compare LLM labels with it, and treat machine-made labels as a draft to check, not as ground truth.

## 37.19 Saving and loading models

Training happens once, on your laptop or in a CI job. Prediction happens thousands of times, in a server. Between the two, the fitted pipeline must be written to a file and read back. This is called **serialisation** (object to bytes) and **deserialisation** (bytes back to object).

### joblib in three lines

```python
import joblib

joblib.dump(model, "models/scam_clf.joblib")            # save the whole fitted pipeline
model = joblib.load("models/scam_clf.joblib")           # load it back, ready to predict
model.predict_proba(["Aap ka account band ho gaya hai, OTP bhejain"])[:, 1]
```

The file contains everything `fit` learned: both TF-IDF vocabularies and IDF weights, the logistic regression weights, and every hyperparameter. Our scam model is about 100 KB. You do not need the training data to use it.

> **The problem it solved:** Python's built-in **pickle** module can save almost any object, but it is slow and memory-hungry for objects holding large NumPy arrays, which is exactly what fitted models are. **joblib**, a library that grew up alongside scikit-learn, uses the pickle protocol but stores large arrays efficiently and can compress them (`joblib.dump(model, path, compress=3)`). scikit-learn's documentation has long recommended it for saving models.

> **Difference:** **pickle vs joblib vs skops vs ONNX.** **pickle** is built into Python and saves any object; fine for small models. **joblib** uses pickle underneath but handles big NumPy arrays better; it is the usual choice for scikit-learn. **skops** (`skops.io`) is a format designed for sharing scikit-learn models more safely: it refuses to load types you have not explicitly trusted. **ONNX** (via the `skl2onnx` converter) turns the model into a language-neutral graph that ONNX Runtime can run from Python, C#, Java or JavaScript, without scikit-learn installed. Use joblib for your own models in your own Python service; consider skops for models from other people, and ONNX when the model must run outside Python.

### What must be true when you load

A pickle file does not contain your code. It contains **references** to classes and functions by their import path, plus the learned data. Loading works only if:

1. The same libraries are installed, ideally at the **same versions** (scikit-learn, NumPy, SciPy).
2. Every custom class or function the model uses can be imported **by the same module path** as during training.

```python
# This fails at save time: a lambda has no importable name
TfidfVectorizer(preprocessor=lambda s: s.lower())
# PicklingError: Can't pickle <function <lambda> ...>: it's not found as __main__.<lambda>

# This saves, but fails at load time in the API
# (the function was defined in the training script, i.e. in module __main__)
def clean(s): return s.lower()
# AttributeError: Can't get attribute 'clean' on <module '__main__' ...>
```

That is why `normalise` lives in `src/text.py` and why we ran training with `python -m src.train_scam`: the pickle records `src.text.normalise`, and the API can import `src.text` too.

> **Common mistake:** Training in one scikit-learn version and loading in another. scikit-learn warns with `InconsistentVersionWarning` when the versions differ, and the internal format of fitted models can change between releases, so the model may load and silently behave differently, or fail. Store `sklearn.__version__` in the model card (we did), pin the exact versions in the API's `requirements.txt`, and retrain rather than "upgrade" a saved model.

```bash
pip freeze | grep -E "scikit-learn|numpy|scipy|joblib" > api/requirements-ml.txt
# scikit-learn==1.x.y     ← use the versions printed by YOUR environment
```

### Pickle files can run code

> **Warning:** Loading a pickle or joblib file can **execute arbitrary code**. The format lets an object say "to rebuild me, call this function with these arguments", and that function can be anything, including one that deletes files or sends your API keys to an attacker. Never load a model file from an untrusted source: an email attachment, a random GitHub repository, a public upload form, or a storage bucket other people can write to.

Here is a harmless demonstration of the mechanism:

```python
import pickle


class Surprise:
    def __reduce__(self):
        # pickle calls print(...) when this object is LOADED
        return (print, ("this code ran while loading the file!",))


data = pickle.dumps(Surprise())
pickle.loads(data)              # prints: this code ran while loading the file!
```

Replace `print` with `os.system` and you can see the danger. Protect yourself:

- Load only files **you** produced, from storage only your team and CI can write to.
- Record a **SHA-256 hash** of the file at training time and check it before loading (the API in section 37.20 does this). For real protection, keep the expected hash somewhere an attacker who can replace the model file cannot also change, such as an environment variable set by your deployment.
- For models from other people, prefer `skops.io` or ONNX, and read what a file contains before trusting it.

### Versioning models

Six months from now someone will ask "which model flagged this message, and how good was it?". You can only answer if every model has a version and a record.

```json
{
  "version": "scam-tfidf-lr-20261119-1836",
  "threshold": 0.39297361634869976,
  "trained_at": "2026-11-19T18:36:12.402114+00:00",
  "sha256": "775f04bd6cd7c0c56125...",
  "sklearn_version": "1.9.1",
  "train_rows": 2688,
  "test_rows": 673,
  "data_file": "data/raw/sms.csv",
  "metrics": { "test_pr_auc": 0.9783, "test_recall": 0.9812, "test_precision": 0.9874 }
}
```

This small JSON file is a **model card**: a short description of what the model is, how it was trained and how well it performed. A professional record also includes the Git commit of the training code and a version or hash of the dataset. Good habits:

| Habit | Why |
|---|---|
| Never overwrite a model file; write a new versioned one | You can roll back in seconds when the new model misbehaves |
| Keep the model card next to the model | The threshold, metrics and versions travel with it |
| Store models in object storage (S3, Google Cloud Storage), not Git | Large binary files make repositories slow (section 37.3) |
| Return `model_version` in every API response and log it | You can trace any prediction to the exact model |
| Use a **model registry** when you have many models | MLflow, Weights & Biases and cloud platforms track versions, metrics and stages ("staging", "production"); Chapter 43 |

> **Difference:** **Model file vs model card vs model registry.** The **model file** (`.joblib`) is the trained object the code loads. The **model card** is human-readable metadata about one model: version, data, threshold, metrics, limits. A **model registry** is a service that stores many model files and their cards, and records which version is deployed where. You need the first two from day one; the third when a team manages several models.

> **In one line:** Save the fitted pipeline with joblib, keep custom code importable, pin library versions, record a model card with version and hash, and never load a pickle you did not create.

> **From the past:** In early 2024 the security company **JFrog** reported that it had found malicious machine learning models uploaded to **Hugging Face**, the most popular site for sharing models. Some of these files were PyTorch models saved with pickle, and loading them ran hidden code. In one case the code opened a connection that would give an outsider control of the machine that loaded the model. Nothing was "hacked" in Hugging Face itself; the attack simply used the fact that pickle can run code, as described above. Hugging Face scans uploads and promotes **safetensors**, a format that stores only numbers and cannot run code. The lesson for you: treat a downloaded model file like a downloaded program, and prefer formats that store data only.

## 37.20 Serving the model with FastAPI

The model is a file. Now it must answer HTTP requests from the ScamShield Flutter app. Chapter 26 (Python for Backend and FastAPI) taught FastAPI in depth; here we apply it to ML serving, where a few extra rules matter.

```text
┌──────────────┐  POST /predict   ┌────────────────────────────────────┐
│ Flutter app  │  {"text": ...}   │ FastAPI service                    │
│ (Dio)        │ ───────────────▶ │                                    │
│              │                  │  start-up (lifespan):              │
│              │                  │    read scam_clf.json              │
│              │                  │    check sha256, joblib.load ONCE  │
│              │                  │                                    │
│              │                  │  each request:                     │
│              │                  │    Pydantic validates the body     │
│              │ ◀─────────────── │    model.predict_proba([text])     │
│              │  {"label":       │    compare with the threshold      │
└──────────────┘   "scam", ...}   └────────────────────────────────────┘
```

### The service

```python
# api/main.py: serve the ScamShield baseline classifier over HTTP
import hashlib
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal

import joblib
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

logger = logging.getLogger("scam_api")
MODEL_DIR = Path(os.getenv("MODEL_DIR", "models"))

# ---------- request and response schemas ----------
Message = Annotated[str, Field(min_length=1, max_length=2000)]


class PredictRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)   # "  hi  " → "hi" before checks
    text: Message


class BatchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texts: Annotated[list[Message], Field(min_length=1, max_length=100)]


class Prediction(BaseModel):
    label: Literal["scam", "safe"]
    scam_probability: float = Field(ge=0, le=1)
    threshold: float
    model_version: str


# ---------- load the model once, at start-up ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    card = json.loads((MODEL_DIR / "scam_clf.json").read_text())
    path = MODEL_DIR / "scam_clf.joblib"
    if hashlib.sha256(path.read_bytes()).hexdigest() != card["sha256"]:
        raise RuntimeError("model file does not match its model card; refusing to load")
    app.state.model = joblib.load(path)       # we produced this file and checked its hash
    app.state.card = card
    logger.info("loaded model %s", card["version"])
    yield
    app.state.model = None                    # shutdown: nothing to close for scikit-learn


app = FastAPI(title="ScamShield classifier", lifespan=lifespan)


def score(request: Request, texts: list[str]) -> list[Prediction]:
    model, card = request.app.state.model, request.app.state.card
    probs = model.predict_proba(texts)[:, 1]     # one call for the whole batch: much faster
    return [
        Prediction(
            label="scam" if p >= card["threshold"] else "safe",
            scam_probability=round(float(p), 4),
            threshold=round(card["threshold"], 4),
            model_version=card["version"],
        )
        for p in probs
    ]


@app.get("/health")
def health(request: Request) -> dict:
    if getattr(request.app.state, "model", None) is None:
        raise HTTPException(status_code=503, detail="model not loaded")
    return {"status": "ok", "model_version": request.app.state.card["version"]}


@app.post("/predict")
def predict(body: PredictRequest, request: Request) -> Prediction:
    # A plain `def` endpoint: FastAPI runs it in a worker thread, so this
    # CPU-bound call does not block the event loop for other requests.
    return score(request, [body.text])[0]


@app.post("/predict/batch")
def predict_batch(body: BatchRequest, request: Request) -> list[Prediction]:
    return score(request, body.texts)
```

Each design decision has a reason:

| Decision | Reason |
|---|---|
| Load in the **lifespan**, store on `app.state` | Loading takes time and memory; do it once per process, not per request. If the file is missing or tampered with, the server fails at start-up, loudly, instead of on the first user's request |
| Pydantic `min_length` / `max_length` | Empty messages are meaningless; a 5 MB "message" would waste CPU. Bad input gets a `422` with a clear error before your code runs |
| `str_strip_whitespace=True` | `"   "` becomes `""` and is rejected by `min_length=1` |
| `Literal["scam", "safe"]` in the response | The API contract says exactly which labels exist; the Flutter app can rely on it |
| Return `scam_probability`, `threshold` and `model_version` | The app can show "93% likely a scam"; logs can trace every answer to a model |
| `def`, not `async def`, for `/predict` | `predict_proba` is CPU work with no `await`. In an `async def` it would block every other request; a `def` endpoint runs in FastAPI's thread pool (Chapter 26, section 26.18) |
| A batch endpoint | Scoring 100 messages in one `predict_proba` call is far faster than 100 separate calls, useful for scanning a whole inbox |

> **Common mistake:** Loading the model inside the endpoint, `model = joblib.load(...)` on every request. It works in a quick demo and then makes every request slow, uses a burst of memory per request and reads the disk thousands of times. Load once at start-up. If you run several Uvicorn workers, remember each worker is a separate process with its **own** copy of the model in memory: fine at 100 KB, a real cost for a 2 GB model.

> **Difference:** **Lifespan vs `@app.on_event("startup")`.** Both run code when the server starts. `on_event("startup")` and `on_event("shutdown")` are the older, **deprecated** style with two separate functions. The **lifespan** is one async context manager: code before `yield` runs at start-up, code after runs at shutdown, and objects created before `yield` are naturally available for clean-up after it. Use the lifespan in new code.

### Running and calling it

```bash
pip install fastapi "uvicorn[standard]"
uvicorn api.main:app --reload --port 8000       # run from the project root
# open http://localhost:8000/docs for the automatic Swagger page
```

```bash
curl -s -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"text": "Mubarak ho! Aap ka inaam Rs 50,000 nikla hai. Fee jama karwain"}'
```

```json
{"label": "scam", "scam_probability": 0.986, "threshold": 0.393,
 "model_version": "scam-tfidf-lr-20261119-1836"}
```

An empty message is rejected by Pydantic before your code runs:

```json
{"detail": [{"type": "string_too_short", "loc": ["body", "text"],
  "msg": "String should have at least 1 character", "input": "",
  "ctx": {"min_length": 1}}]}
```

> **Warning:** Messages sent to ScamShield are private: OTPs, bank details, family conversations. Do not log the full text of every request "for debugging". Log the model version, the probability, the label and a request ID. If you need texts for retraining, store them only with the user's consent (the "Report as wrong" or "Report scam" buttons), with phone numbers and names removed, and with a deletion policy.

### Testing the service

```python
# tests/test_api.py
import pytest
from fastapi.testclient import TestClient

from api.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:          # `with` runs the lifespan, so the model loads
        yield c


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_obvious_scam_is_flagged(client):
    text = "Aap ka HBL account band ho gaya hai, foran OTP bhejain"
    body = client.post("/predict", json={"text": text}).json()
    assert body["label"] == "scam"
    assert 0.0 <= body["scam_probability"] <= 1.0


def test_genuine_otp_message_is_safe(client):
    text = "Your HBL OTP is 4471. Do not share it with anyone"
    assert client.post("/predict", json={"text": text}).json()["label"] == "safe"


@pytest.mark.parametrize("payload", [{}, {"text": ""}, {"text": "   "}, {"text": "x" * 2001}])
def test_bad_input_is_rejected(client, payload):
    assert client.post("/predict", json=payload).status_code == 422


def test_batch_keeps_order(client):
    texts = ["kal meeting 3 baje hai", "You won Rs 50,000! Pay the fee at bit.ly/claim-pk"]
    labels = [p["label"] for p in client.post("/predict/batch", json={"texts": texts}).json()]
    assert labels == ["safe", "scam"]
```

So that `pytest` can import `api` and `src` from the project root, add this to `pyproject.toml`:

```ini
[tool.pytest.ini_options]
pythonpath = ["."]
```

```bash
pip install pytest httpx
pytest -q
# 8 passed
```

These tests check the **service**, not the model's quality: the model loads, the contract holds, bad input is rejected, and a few obvious cases behave. Model quality is checked by the evaluation in `train_scam.py`. A useful extra is a small file of "must never break" messages (a real scam that hurt a user, a genuine bank alert that was wrongly flagged once) that every new model version must classify correctly before deployment.

> **Difference:** **Service tests vs model evaluation.** **Service tests** (pytest) check that the code works: status codes, schemas, loading, a handful of fixed examples. They must pass 100% of the time. **Model evaluation** measures statistical quality on hundreds or thousands of labelled messages: recall, precision, PR-AUC. It never reaches 100%, and you compare it with the previous model. Run both in CI (Chapter 34) before a new model is deployed.

### Shipping it in Docker

```dockerfile
# Dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt   # pinned: same scikit-learn as training
COPY src/ src/
COPY api/ api/
COPY models/ models/
EXPOSE 8000
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

`api/requirements.txt` lists `fastapi`, `uvicorn[standard]`, `joblib` and the **exact** `scikit-learn`, `numpy` and `scipy` versions from the model card. Copying `models/` into the image ties one image to one model version, which is simple and easy to roll back; larger teams download the model from object storage at start-up instead. Chapter 33 (Docker and Docker Compose) covers images, and Chapter 35 deployment.

### Calling it from the Flutter app

In ScamShield, the Flutter app usually calls the main ScamShield backend (Chapter 26), which handles login and quotas and calls the classifier. During development, or if the classifier is part of that backend, the Dart code is the same. With Dio (Chapter 20, Flutter State, Navigation and Networking):

```dart
// lib/features/scan/scam_api.dart
import 'package:dio/dio.dart';

class ScamCheck {
  const ScamCheck({
    required this.label,
    required this.scamProbability,
    required this.modelVersion,
  });

  final String label;
  final double scamProbability;
  final String modelVersion;

  bool get isScam => label == 'scam';

  factory ScamCheck.fromJson(Map<String, dynamic> json) => ScamCheck(
        label: json['label'] as String,
        scamProbability: (json['scam_probability'] as num).toDouble(),
        modelVersion: json['model_version'] as String,
      );
}

class ScamApi {
  ScamApi(this._dio);
  final Dio _dio;

  Future<ScamCheck> check(String text) async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/predict',
      data: {'text': text},                      // Dio encodes the map as JSON
    );
    return ScamCheck.fromJson(res.data!);
  }
}

// Android emulator: 10.0.2.2 is your laptop. Real phone: your laptop's LAN IP.
final dio = Dio(BaseOptions(
  baseUrl: 'http://10.0.2.2:8000',
  connectTimeout: const Duration(seconds: 5),
  receiveTimeout: const Duration(seconds: 10),
));
```

```dart
final result = await ScamApi(dio).check(pastedText);
if (result.isScam) {
  final percent = (result.scamProbability * 100).round();
  // showWarning is your own UI helper, for example a red MaterialBanner
  showWarning('This looks like a scam ($percent% likely). Do not share any OTP or PIN.');
}
```

If the server returns `422`, Dio throws a `DioException` whose `response?.data` holds the validation details; show the user "Please paste a message first" rather than a technical error.

> **Real-world example:** In **ScamShield AI**, this baseline answers in about 2 milliseconds of CPU time per message on a laptop and costs nothing per request. That makes it practical to scan every incoming SMS on the device's behalf, while the slower, paid LLM explanation (Chapter 40) is used only when the user taps "Why?" or when the classifier is unsure.

> **In one line:** Load the model once in the lifespan, validate input with Pydantic, run CPU-bound prediction in a `def` endpoint, return the probability and model version, test the contract with `TestClient`, and pin library versions in the Docker image.

> **Looking ahead:** Small models like this one no longer need a Python server to run. ONNX Runtime already runs exported models on phones, in browsers and inside other languages, and phone makers keep adding hardware for on-device models. Expect more small classifiers to run on the device itself, which saves server cost and keeps private messages on the phone. A server API like this one will still be needed for models that change often and for checks that need fresh data. What to learn now: how to export a model, how to check that the exported version gives the same predictions, and how to keep preprocessing identical in both places.

## 37.21 The baseline and the LLM: how they work together

You will meet LLMs properly in Chapters 39 (NLP, Transformers and Large Language Models) and 40 (Prompt Engineering and Building with LLM APIs). An LLM can read a Roman Urdu message, understand a scam story it has never seen and explain its verdict in friendly Urdu. So why build a TF-IDF model at all?

| | TF-IDF + logistic regression (this chapter) | LLM with a prompt (Ch 40) | Embeddings + classifier (Ch 41) | Fine-tuned model (Ch 43) |
|---|---|---|---|---|
| Labelled data needed | Hundreds to thousands | None to a few examples | Hundreds | Thousands |
| Cost per message | Practically zero | Paid per token | Small (one embedding call or a local model) | Hosting or per-token |
| Speed | About a millisecond | About a second or more | Tens of milliseconds | Varies |
| Understands new wording and paraphrases | Poorly | Well | Well | Well |
| Explains itself in plain language | Only through weights | Yes, in Urdu or English | No | Depends |
| Runs offline or on-device | Yes | No (unless a small local model) | Possibly | Possibly |
| Privacy | Text stays on your server | Text goes to the provider | Depends on where embeddings run | Depends on hosting |
| Easy to measure and reproduce | Yes, deterministic | Harder: outputs vary | Yes | Yes |

The baseline has two jobs. First, it is a **yardstick**: when you try an LLM prompt in Chapter 40, you run it on the same test set and compare recall and precision with 0.981 and 0.987. If an expensive model cannot beat a free one, you have learned something important. Second, it is a **first filter** in a cascade, as sketched in Chapter 36:

```python
# app/services/verdict.py: cheap model first, LLM only when unsure
SAFE_BELOW = 0.10     # both thresholds chosen on validation data, like section 37.18
SCAM_ABOVE = 0.90


def route(scam_probability: float) -> str:
    if scam_probability < SAFE_BELOW:
        return "safe"             # confident: answer immediately, no LLM cost
    if scam_probability > SCAM_ABOVE:
        return "scam"             # confident: warn immediately, template explanation
    return "ask_llm"              # unsure: send to the LLM for a careful verdict
```

```text
message ─▶ TF-IDF classifier (≈1 ms, free)
              │
              ├── p < 0.10 ───────────▶ "looks safe"
              ├── p > 0.90 ───────────▶ "scam" + template warning
              └── in between ─────────▶ LLM (≈1-3 s, paid) ─▶ verdict + Urdu
                                         (Chapter 40)          explanation
```

On our practice test set, 16% of messages fall in the middle band, so the LLM would be called for about one message in six. Measure that share on your real validation data; it decides your monthly LLM bill.

> **Difference:** **A baseline vs a production model.** A **baseline** is the simplest reasonable solution, built to set the bar and to catch problems in the data and the metric early. A **production model** is whatever beats the baseline enough to justify its extra cost and complexity. Sometimes the baseline *is* the production model, at least for the first version. Skipping the baseline means you never know whether the fancy model is actually good.

### Keeping the model healthy

A deployed model slowly gets worse even if nobody touches it, because the world changes. Scammers invent new stories (a new government scheme, a new wallet app), so the messages coming in no longer look like the training data. This is called **data drift**. Plan for it from the first release:

- Show "Was this right?" buttons in the app and store the answers, with consent, as new labelled data.
- Track the share of messages flagged as scam per day and the share sent to the LLM. A sudden jump or drop means something changed.
- Retrain on a schedule (for example monthly) with the new labels, evaluate the new model on a fresh test set **and** on the "must never break" file, and deploy it only if it beats the current one.
- Keep the previous model file so you can roll back in seconds.

Chapter 43 (Fine-Tuning, Evaluation and Deploying AI Systems) turns these habits into a full MLOps workflow.

> **Real-world example:** Suppose a new scam wave arrives in **ScamShield AI**: "Your FBR tax refund of Rs 18,500 is ready, submit details at fbr-refund.info". The TF-IDF model has never seen "FBR" or "refund" in a scam, but the link (normalised to "urltoken") and the amount still raise its score to about 0.63, in the uncertain middle band, so the LLM handles these messages. Reviewers label the reported ones, the next monthly retrain learns the new words, and the cheap model takes over again. The cascade keeps users protected while the baseline catches up.

> **In one line:** The TF-IDF baseline is the yardstick every LLM approach must beat and a free first filter that sends only uncertain messages to the expensive model; monitor it and retrain it as scams change.

> **From the past:** In 2008 **Google** launched **Google Flu Trends**, which estimated how much flu was spreading in a region from how often people searched for flu-related terms. For a few years it seemed to give answers faster than official health reports. In the 2012 to 2013 flu season it badly overestimated the peak, predicting almost twice as many cases as the US Centers for Disease Control later reported. A 2014 paper in the journal Science described the problem: the search patterns behind the model had changed, partly because Google's own search features changed, but the model was not updated to match. Google stopped publishing the estimates in 2015. The lesson for you: a model that once worked can quietly drift as the world changes, so monitor it against real outcomes and retrain it.

## Machine learning cheat sheet

| Task | scikit-learn | Remember |
|---|---|---|
| Split | `train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)` | Split before fitting anything |
| Time or group split | `TimeSeriesSplit`, `GroupKFold`, `GroupShuffleSplit` | Future and same-person rows must not leak |
| Fill missing | `SimpleImputer(strategy="median")` | Inside the pipeline |
| Scale | `StandardScaler()` | Needed for linear models, k-NN, SVM, k-means, PCA |
| Categories | `OneHotEncoder(handle_unknown="ignore")` | Not `pd.get_dummies` for deployed models |
| Text | `TfidfVectorizer(ngram_range=(1, 2), min_df=2)` | Add `analyzer="char_wb"` for misspellings |
| Mixed columns | `ColumnTransformer([("num", ..., cols), ("cat", ..., cols)])` | `remainder="drop"` by default |
| Chain steps | `Pipeline([("prep", prep), ("model", model)])` | Tune with `step__param` |
| Baselines | `DummyRegressor`, `DummyClassifier` | Every model must beat them |
| Regression | `LinearRegression`, `Ridge`, `HistGradientBoostingRegressor` | Report MAE or RMSE plus R² |
| Classification | `LogisticRegression`, `RandomForestClassifier`, `HistGradientBoostingClassifier`, `XGBClassifier` | Try the simple one first |
| Text classification | `MultinomialNB`, `LogisticRegression`, `LinearSVC` on TF-IDF | Strong, cheap baselines |
| Probabilities | `predict_proba(X)[:, 1]` | Choose the threshold yourself |
| Confusion matrix | `confusion_matrix(y, pred).ravel()` → `tn, fp, fn, tp` | Rows are actual, columns predicted |
| Classification metrics | `precision_score`, `recall_score`, `f1_score`, `roc_auc_score`, `average_precision_score` | PR-AUC for rare positives |
| Regression metrics | `mean_absolute_error`, `root_mean_squared_error`, `r2_score` | In real units, against a baseline |
| Cross-validation | `cross_val_score`, `cross_validate`, `StratifiedKFold` | Mean ± standard deviation |
| Out-of-fold predictions | `cross_val_predict(..., method="predict_proba")` | For choosing thresholds without a test set |
| Tuning | `GridSearchCV`, `RandomizedSearchCV` | Log scale for `C`, `alpha`, learning rate |
| Imbalance | `class_weight="balanced"`, threshold from `precision_recall_curve` | Resample only inside training folds |
| Clustering | `KMeans(n_clusters=k, n_init=10)`, `silhouette_score` | Scale first; you name the clusters |
| Compression | `PCA(n_components=0.95)`, `TruncatedSVD` for sparse | Scale first |
| Importance | `permutation_importance(model, X_test, y_test)` | Works for any model |
| Save and load | `joblib.dump(model, path)`, `joblib.load(path)` | Same versions; trusted files only |
| Serve | FastAPI lifespan + `def` endpoint + Pydantic schema | Load once; return the model version |

## Chapter summary

- **Machine learning** learns rules from examples. A **model** is a function from **features** (`X`) to a **label** (`y`); **training** sets its **parameters**; you choose its **hyperparameters**. Always start with a simple **baseline**.
- A project follows a loop: define the problem and metric, collect, clean, explore, split, engineer features, train, evaluate, test once, deploy and monitor. The algorithm is a small part.
- **pandas** loads and cleans data with repeatable code. **EDA** checks types, missing values, class balance and relationships, and catches leaks that look "too good to be true".
- **Feature engineering** turns raw data into numbers: one-hot encoding for categories, scaling for distance-based and regularised models, parts of dates, and **TF-IDF** for text.
- Split into training, validation and test sets **before** fitting anything. **Data leakage** (target, contamination, duplicates, time, groups) makes offline scores lie.
- **Linear regression** minimises squared error, by a formula or by **gradient descent**. Judge regression with MAE or RMSE and R², against a "predict the mean" baseline.
- **Logistic regression** passes a linear score through a sigmoid and is trained with **log loss**; `predict_proba` gives a probability you threshold yourself.
- **Accuracy** misleads on imbalanced data. Use the **confusion matrix**, **precision** (false alarms), **recall** (misses), **F1**, **ROC-AUC** and **PR-AUC**, and choose by the cost of each mistake. For ScamShield, recall comes first, with a precision floor.
- k-NN, decision trees, random forests, gradient boosting (XGBoost), SVMs and Naive Bayes each have their niche; on tables, gradient boosting usually wins, but a linear model often matches it and is easier to explain.
- **Underfitting** is high bias, **overfitting** is high variance. **Regularisation** (L1, L2, tree depth, early stopping) and more data push towards the sweet spot; learning curves show which one you need.
- **Cross-validation** gives stable scores with an error bar. Tune hyperparameters with grid or randomised search inside cross-validation; treat differences smaller than the standard deviation as ties.
- For **imbalanced data**, stratify, use the right metric, move the threshold, then try class weights; resample only inside training folds.
- **Pipelines** and **ColumnTransformer** bundle preprocessing and the model so they are fitted only on training data and applied identically everywhere; custom transformers follow the `fit` / `transform` rules.
- **k-means** finds groups without labels and **PCA** compresses correlated features; both need scaled data.
- The **ScamShield baseline** combines normalised word and character TF-IDF with balanced logistic regression, chooses its threshold on out-of-fold predictions, and reached 98.1% recall and 98.7% precision on the sealed practice test set. Its remaining "errors" were wrong labels.
- Save models with **joblib**, keep custom code importable, pin versions, write a **model card**, check a hash, and never load untrusted pickle files.
- Serve with **FastAPI**: load once in the lifespan, validate with Pydantic, predict in a `def` endpoint, return the probability and model version, and test with `TestClient`.
- The baseline is the yardstick for the LLM approaches of Chapters 39 to 41 and a cheap first filter in a cascade; monitor it for **drift** and retrain as scams change.

## Key terms

| Term | Simple meaning |
|---|---|
| Model | A function learned from data: features in, prediction out |
| Feature | One input column describing an example |
| Label | The answer you want the model to predict |
| Training | Adjusting a model's parameters to fit labelled examples |
| Inference | Using a trained model to predict on new data |
| Parameters | Numbers the model learns, such as weights |
| Hyperparameters | Settings you choose before training, such as `C` or `max_depth` |
| Baseline | The simplest reasonable solution, which every model must beat |
| Regression | Predicting a number |
| Classification | Predicting a category |
| DataFrame | pandas' table with named, typed columns |
| EDA | Exploratory data analysis: looking at data before modelling |
| Feature engineering | Turning raw data into informative numeric features |
| One-hot encoding | One 0/1 column per category |
| Standardisation | Rescaling a column to mean 0 and standard deviation 1 |
| Bag of words | Representing text by counts of the words it contains |
| TF-IDF | Word weights that are high for words frequent in one text but rare overall |
| Character n-gram | A sequence of n characters, robust to misspellings |
| Training set | Data the model learns from |
| Validation set | Data used to choose models and settings |
| Test set | Data used once, at the end, for an honest score |
| Data leakage | Information unavailable at prediction time sneaking into training |
| Stratified split | A split that keeps the class proportions the same in every part |
| Loss | A number measuring how wrong the model is |
| Gradient descent | Repeatedly stepping the weights downhill on the loss |
| Linear regression | A weighted sum of features plus a constant, predicting a number |
| Logistic regression | A linear score passed through a sigmoid, giving a probability |
| Log loss | The classification loss that punishes confident mistakes |
| Threshold | The probability above which you predict the positive class |
| Confusion matrix | A table of true and false positives and negatives |
| Precision | Of everything flagged, the share that was right |
| Recall | Of all real positives, the share that was found |
| F1 score | The harmonic mean of precision and recall |
| ROC-AUC | The chance a random positive scores higher than a random negative |
| PR-AUC | Area under the precision-recall curve; good for rare positives |
| MAE | Mean absolute error, in the label's units |
| RMSE | Root mean squared error; punishes big misses more |
| R² | Share of the label's variation the model explains |
| k-NN | Predicting from the k most similar training examples |
| Decision tree | A learned flowchart of yes/no questions |
| Random forest | Many randomised trees whose votes are averaged |
| Gradient boosting | Trees added one after another, each fixing earlier errors |
| SVM | A classifier that finds the widest margin between classes |
| Naive Bayes | A probabilistic classifier assuming independent features |
| Overfitting | Memorising training data and failing on new data |
| Underfitting | Being too simple to capture the pattern |
| Bias (statistical) | Error from a model's wrong assumptions |
| Variance | Error from sensitivity to the particular training sample |
| Regularisation | A penalty that keeps a model simple |
| Cross-validation | Repeating training and validation on rotating folds |
| Out-of-fold prediction | A prediction for a row from a model that did not train on it |
| Grid search | Trying every combination of hyperparameter values |
| Class weights | Making mistakes on a rare class count more in training |
| Pipeline | A chain of preprocessing steps and a model, used as one object |
| ColumnTransformer | Applies different steps to different groups of columns |
| FeatureUnion | Applies several transformers to the same input and joins the results |
| k-means | Clustering rows into k groups around centroids |
| Silhouette score | How well each point fits its own cluster compared with the next |
| PCA | Compressing features into a few directions of greatest variation |
| Serialisation | Turning an object into bytes to save it to a file |
| joblib | The usual library for saving and loading scikit-learn models |
| Model card | A short record of a model's version, data, threshold and metrics |
| Model registry | A service that stores model versions and tracks deployments |
| Lifespan | FastAPI's start-up and shutdown hook, used to load the model once |
| Data drift | Incoming data changing so it no longer resembles the training data |
| Cascade | A cheap model handles confident cases; an expensive one handles the rest |

## Exercises

1. For each of these, write the problem type, the label, three features known at prediction time and the metric you would use: predicting NOX device battery hours left, deciding whether a BloodBridge donor will respond, and flagging a Pillpoint stock entry as a typo.
2. Load `data/raw/pillpoint_sales.csv`, run `clean_sales` from section 37.4 and write five EDA findings in plain English, each backed by one number or chart.
3. Find the leak: a BloodBridge dataset contains `distance_km`, `blood_group`, `minutes_to_accept` and `donor_rating_after_donation`. Which columns must you drop to predict `responded`, and why?
4. Extend `LinearRegressionGD` from section 37.8 with an L2 penalty `alpha`. Show that larger `alpha` shrinks the weights, and compare your weights with scikit-learn's `Ridge` on scaled data.
5. On the BloodBridge data, print the confusion matrix, precision and recall of the logistic regression at thresholds 0.5, 0.3 and 0.1. Explain to a non-technical BloodBridge manager which you would choose and why.
6. Compute precision at 20 for the BloodBridge model: for each of 50 random groups of 200 test donors, notify the top 20 by probability and count how many responded. Compare with notifying the 20 nearest donors.
7. Train a decision tree with `max_depth` from 1 to 15 and plot training and test ROC-AUC. Mark where underfitting ends and overfitting begins.
8. Rebuild the BloodBridge model as a single `Pipeline` with the `NightFlag` transformer from section 37.16, then add a second custom transformer that adds `is_eligible` (`days_since_donation >= 90`). Tune one of its hyperparameters with `GridSearchCV`.
9. Cluster the Pillpoint pharmacies with `k` from 2 to 7 **without** a `StandardScaler`. Compare the cluster averages with the scaled version and explain the difference.
10. Run `scripts/make_sms.py` and `src/train_scam.py`. Then train the same model **without** removing duplicates. How do the cross-validated and test scores change, and why are the new numbers less trustworthy?
11. Collect 30 messages of your own (at least 10 in Roman Urdu with unusual spellings, none containing real personal data), label them, and evaluate the saved model on them. Read every mistake and decide whether it is a model mistake or a labelling mistake.
12. Change `TARGET_RECALL` to 0.99 and `MIN_PRECISION` to 0.95. Does a valid threshold exist? If not, what does the error message tell you to do, and what would you try first?
13. Run the FastAPI service, call `/predict` and `/predict/batch` with `curl`, and add a test that a tampered model file (change one byte of a copy) makes start-up fail.
14. Connect a Flutter screen to the service with the `ScamApi` class from section 37.20: a text field, a "Check" button, a red or green result card showing the probability, and a friendly error for empty input.

## Interview questions

> **Interview:** What is data leakage? Give two examples and explain how you prevent it.

Data leakage is when information that will not be available at prediction time influences training, so offline scores are higher than real-world performance. One example is target leakage: using `minutes_to_accept` to predict whether a donor responds, when that value only exists after they respond. Another is train-test contamination: fitting a scaler or a TF-IDF vocabulary on the whole dataset before splitting, so the test rows shape the preprocessing. Duplicates across splits, random splits of time series and the same user in both sets are other forms. I prevent it by splitting first, putting all preprocessing inside a scikit-learn `Pipeline` so it is fitted only on training folds, using time-based or grouped splits where needed, deduplicating before splitting, and asking for every feature whether I would really know it at the moment the prediction is made.

> **Interview:** Your scam classifier has 97% accuracy. Your manager is happy. What do you check before agreeing?

I check the class balance first: if 97% of messages are safe, a model that always says "safe" also scores 97% and catches no scams. Then I look at the confusion matrix and at recall and precision for the scam class, because missed scams cost users money and false alarms cost trust. I check that the score comes from a held-out test set that was not used for tuning, that duplicates were removed before splitting, and that the threshold was chosen on validation data. Finally I compare with a simple baseline such as Naive Bayes and read a sample of the errors, since some may be labelling mistakes or a sign of a spurious feature.

> **Interview:** Explain precision and recall, and which you would prioritise for ScamShield.

Precision is the share of flagged messages that really are scams, so it measures false alarms. Recall is the share of real scams that were flagged, so it measures misses. Lowering the decision threshold raises recall and usually lowers precision. For ScamShield a missed scam can lead to a stolen OTP or lost money, while a false alarm makes a user double-check a genuine message, so I would prioritise recall, for example at least 95% on validation data. I would also set a precision floor, because if most warnings are false, users learn to ignore them and the high recall becomes useless. The final threshold is a product decision made with those two numbers.

> **Interview:** What is the bias-variance trade-off and how do you diagnose which problem you have?

Expected error on new data comes from bias, which is error from a model too simple to represent the pattern, variance, which is error from a model too sensitive to the particular training sample, and irreducible noise. Making a model more flexible lowers bias and raises variance. I diagnose it by comparing training and validation scores: both poor means high bias, so I add better features, use a more flexible model or reduce regularisation; a high training score with a much lower validation score means high variance, so I add data, regularise, simplify the model or use early stopping. A learning curve tells me whether more data would help: a gap that is still closing says yes, two flat curves say no.

> **Interview:** Why use a scikit-learn `Pipeline` instead of calling each step yourself?

A pipeline makes the preprocessing and the model one object. When it is fitted, each step is fitted only on the data passed to `fit`, so inside cross-validation or a grid search the imputers, scalers and vectorisers are refitted on each training fold and never see the validation rows, which prevents contamination. At prediction time the exact same transformations are applied in the same order, which removes a whole class of train-production mismatch bugs. It also lets you tune preprocessing hyperparameters alongside model ones with the `step__param` syntax, and save and deploy everything as a single file.

> **Interview:** How did you choose the decision threshold for the scam model, and why not use the test set?

I generated out-of-fold probabilities on the training set with `cross_val_predict`, so each message was scored by a model that had not seen it. From those I computed the precision-recall curve and chose, among thresholds reaching at least 95% recall and 90% precision, the one with the best precision. That threshold, 0.393, was frozen and saved in the model card, and only then did I score the test set once. If I had picked the threshold on the test set, the test score would no longer be an honest estimate, because the choice would be fitted to those particular messages, and production performance would be worse than reported.

> **Interview:** Why do character n-grams help for Roman Urdu messages?

Roman Urdu has no standard spelling, so the same word appears as "bhejain", "bhejen" and "bhejein", or "account", "acount" and "akaunt". A word-level model treats each spelling as an unrelated token, and rare spellings are dropped by `min_df` or never seen in training. Character n-grams break words into overlapping pieces such as "acc", "cou" and "unt", and different spellings share most of these pieces, so an unseen spelling still activates weights learned from familiar ones. In practice I combine word features, which capture phrases like "share otp", with `char_wb` features in a `FeatureUnion`. On new misspelled scam messages this raised the scam probability noticeably compared with words alone.

> **Interview:** What are the risks of saving models with pickle or joblib, and how do you manage them?

Loading a pickle file can execute arbitrary code, because the format can tell Python to call any function while rebuilding an object, so a malicious model file is effectively malware. I only load files my team produced, from storage only CI and the team can write to, and I check a SHA-256 hash recorded at training time before loading. For models from outside I prefer formats such as skops or ONNX. The other risk is compatibility: a model stores references to classes and functions by import path, so custom code must live in importable modules, and library versions must match, so I record `sklearn.__version__` in the model card, pin versions in the serving image and retrain rather than load old models in new library versions.

> **Interview:** How would you serve a scikit-learn model in production with FastAPI?

I load the model once in the FastAPI lifespan and store it on `app.state`, so requests never pay the loading cost, and the server fails at start-up if the file is missing or its hash does not match. Requests and responses are Pydantic models with length limits, so bad input gets a 422 before my code runs. The prediction endpoint is a plain `def` because `predict_proba` is CPU-bound and FastAPI runs `def` endpoints in a thread pool, which keeps the event loop free; I also offer a batch endpoint because vectorised prediction is much faster. Responses include the probability, the threshold and the model version, logs record the version but not private message text, tests use `TestClient` with the lifespan, and the Docker image pins the same scikit-learn version used for training.

> **Interview:** If LLMs can detect scams, why build a TF-IDF and logistic regression model?

The classic model costs practically nothing per message, answers in about a millisecond, runs on our own server so private messages do not leave it, is deterministic and easy to evaluate, and its weights can be inspected. It gives a baseline: any LLM approach must beat its recall and precision on the same test set to justify its cost and latency. It also works as the first stage of a cascade, answering confident cases directly and sending only the uncertain middle band to an LLM, which cuts LLM calls to a fraction of traffic. The LLM adds understanding of new scam stories and explanations in Urdu, and its verdicts on uncertain messages can become new labels for retraining the cheap model.
