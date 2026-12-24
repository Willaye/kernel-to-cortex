# Chapter 10: Data Science and Statistics

Every app you build collects data. BloodBridge records every blood request and every donor who answered. NOX stores millions of GPS points. A food delivery app writes a row for every order, every rider and every minute a customer waits. Most of that data is never looked at. When it is, the questions are always similar: "Are deliveries getting slower?", "Did the new feature help?", "Which restaurants cause most of the complaints?", "How many riders do we need next Saturday?". The person who can answer those questions quickly and correctly, with numbers that hold up when someone checks them, becomes very valuable to any team.

That person does not need a PhD. She needs three skills that this chapter teaches. The first is **data wrangling**: loading messy data, cleaning it and reshaping it with pandas, Polars and DuckDB. The second is **visualisation**: drawing charts with Matplotlib, Seaborn and Plotly that show the truth clearly. The third is **statistics**: knowing when a difference is real and when it is noise, so that you do not ship a "winning" feature that won only by luck. On top of these, you will learn A/B testing, time series and dashboards with Streamlit, which are the everyday tools of product analytics.

Chapter 2 gave you the basic maths (mean, variance, probability) and Chapter 3 used pandas to prepare data for machine learning. This chapter goes much deeper into the analysis itself. It is a practical chapter. Almost every section uses the same dataset, 60,000 food delivery orders from three cities, which you will generate with a script in section 10.4. The chapter ends with a full analysis of that data, from the first question to a one-page memo with a recommendation.

**What you will learn in this chapter**

- What data science is, and how it differs from data analysis, data engineering and ML engineering
- The data science workflow, from question to decision
- How to set up a Python analysis project with uv, and how to use Jupyter notebooks without the usual traps
- pandas in depth: `Series` and `DataFrame`, the index, `loc` and `iloc`, filtering, cleaning, missing data, categorical data, dates and time zones
- Grouping with `groupby`, joining with `merge`, reshaping with `pivot_table` and `melt`, and writing clean code with method chaining
- How to make pandas fast, and when to choose Polars instead
- DuckDB for SQL directly on CSV and Parquet files
- File formats: CSV, JSON, JSON Lines and Parquet, and why Parquet wins for analysis
- Matplotlib's anatomy, Seaborn's statistical plots and Plotly's interactive charts
- How to choose the right chart, and the chart mistakes that mislead people
- Descriptive statistics, distributions (normal, binomial, Poisson), sampling and the central limit theorem
- Confidence intervals and hypothesis testing (t-test, chi-square, Mann-Whitney), and the common ways people misread p-values
- A/B testing end to end: metrics, sample size, running, analysing, and pitfalls such as peeking
- Correlation versus causation, confounders and Simpson's paradox
- Time series: resampling, rolling windows, seasonality and simple forecasting
- Dashboards with Streamlit, and how to tell a clear story with data
- A complete end-to-end analysis of food delivery orders

> **Analogy:** Think of a data analyst as a **detective**. A detective starts with a question ("who took the money?"), not with a pile of evidence. She collects evidence, and much of it is dirty: smudged fingerprints, witnesses who contradict each other. She cleans and sorts it. She looks for patterns, and she forms theories. Then she tests each theory, because a pattern can be a coincidence. Finally she presents the case to a jury in plain words, with the strongest evidence first. Data science follows the same steps: question, collect, clean, explore, test, present. We will come back to the detective throughout the chapter.

## 10.1 What data science is

### A working definition

**Data science** is the practice of using data to answer questions and support decisions. It mixes three things: programming (to load and transform data), statistics (to tell signal from noise) and knowledge of the business (to ask the right question and to know what the answer means).

The output of data science is usually not software. It is a **decision**: roll out the feature or not, hire more riders in Karachi or not, change the delivery fee or not. Sometimes the output is a dashboard that people check every morning. Sometimes it is a model that later becomes a product feature, and then ML engineers take over.

> **The problem it solved:** For most of the twentieth century, statistics was done on small datasets collected on purpose: a survey of 1,000 people, a field trial of a new fertiliser. Computers changed that. In 1962 the American statistician **John Tukey** published "The Future of Data Analysis", arguing that analysing data was a science of its own, wider than mathematical statistics, and that computers would change how it was done. In 1977 his book **Exploratory Data Analysis** taught people to look at data with simple plots before testing any theory, and gave us the box plot. In the 2000s, web companies such as Google, Facebook and LinkedIn suddenly had billions of rows of user behaviour, and they needed people who could program, do statistics and talk to product managers at the same time. The job title **data scientist** spread from there. In 2012 the Harvard Business Review ran an article by Thomas Davenport and D. J. Patil called "Data Scientist: The Sexiest Job of the 21st Century", and the role became famous.

### Data science and its neighbours

Four roles work with data, and job adverts mix up their names. The table shows the usual split:

| Role | Main question | Typical output | Main tools |
|---|---|---|---|
| Data analyst | What happened, and why? | Reports, dashboards, answers to ad-hoc questions | SQL, spreadsheets, BI tools, pandas |
| Data scientist | What will happen, what should we do, and did it work? | Experiments, statistical analyses, prototype models | Python, pandas, statistics, scikit-learn, notebooks |
| Data engineer | How do we move and store data reliably? | Pipelines, warehouses, clean tables | SQL, Spark, Airflow, dbt, Kafka, cloud storage |
| ML engineer | How do we put a model into a product and keep it working? | Model services, training pipelines, monitoring | Python, PyTorch, Docker, FastAPI, MLOps tools |

> **Difference:** **Data scientist vs data engineer vs ML engineer.** A data engineer builds the roads: the pipelines that bring clean data from the app's database into a warehouse every hour. A data scientist drives on those roads to answer questions: she queries the warehouse, runs an experiment analysis and recommends a decision. An ML engineer builds a vehicle for other people to use: a model wrapped in an API, retrained on a schedule and monitored in production (Chapter 9). In small companies one person does all three. In big companies they are separate teams, and the hand-offs between them are where many bugs live.

As a full-stack developer, you already have an advantage. You know where the data comes from, because you wrote the code that creates it. You know that `created_at` is in UTC, that cancelled orders have no delivery time, and that the mobile app sends ratings only after the user closes a dialog. Analysts without that knowledge make mistakes that you would spot at once.

> **From the past:** In August 1854 a cholera outbreak killed hundreds of people around Broad Street in Soho, London, within a few days. Most doctors believed cholera spread through bad air. The physician **John Snow** suspected dirty water. He collected the addresses of the dead and marked them on a street map, and the deaths clustered around one public water pump on Broad Street. He also found telling exceptions: workers at a nearby brewery, who drank beer, mostly escaped. He persuaded the local authorities to remove the pump's handle, and the outbreak, which was already falling, ended. Snow's map is still taught as one of the first great pieces of data analysis. The lessons are the same today: start with a question, collect the right data, plot it, and look hard at the exceptions.

> **In one line:** Data science turns data into decisions by combining programming, statistics and knowledge of the business.

## 10.2 The data science workflow

### The steps

Every analysis, from a five-minute question to a three-month project, follows roughly the same steps. The detective analogy maps onto them directly.

```text
   1. Question       What decision will this answer change?
        │
        ▼
   2. Collect        Which data do we have? Export, query, or log more.
        │
        ▼
   3. Clean          Fix types, duplicates, missing values, bad values.
        │
        ▼
   4. Explore        Summaries and charts. Look for patterns and oddities.
        │
        ▼
   5. Test / model   Is the pattern real? How big is it? What will happen?
        │
        ▼
   6. Communicate    One clear message, the evidence, the uncertainty.
        │
        ▼
   7. Decide & act   Ship, stop, or ask a better question.
        │
        └──────────► back to 1 (every answer raises new questions)
```

The arrows are not one-way. While cleaning you will find something odd that changes the question. While exploring you will discover that the data you need was never logged. That is normal. In industry this loop has names such as **CRISP-DM** (a process model from the late 1990s), but the idea is the same.

### Step 1 is the one people skip

Most failed analyses fail at step 1. Someone says "look at the orders data and find insights", and a week later there are thirty charts and no decision. A good question has three parts:

- **A decision.** "Should we roll out smart dispatch to all cities?"
- **A metric.** "Average delivery time, with cancellation rate as a guardrail."
- **A threshold.** "We will roll out if it saves at least one minute without raising cancellations."

Write those three things down before you open a notebook. They keep the analysis short and stop you from searching until something looks interesting.

> **Common mistake:** Torturing the data until it confesses. If you slice the data by city, then by hour, then by cuisine, then by payment method, you will always find some slice where something "significant" happens, just by chance. This is called **p-hacking** or the garden of forking paths. The fix is to write the question and the main comparison down first, and to label anything you find later as "exploratory, needs a new test".

> **Real-world example:** A food delivery app like **foodpanda** gets a complaint from its operations team: "riders say dinner time in Karachi is chaos". A weak response is to export all orders and draw charts. A strong response starts with the decision: "Should we add rider incentives for Karachi dinner shifts?". That needs one metric (late delivery rate, meaning more than 45 minutes), one comparison (Karachi dinner versus other cities and times), and one check (is the difference explained by distance rather than by the city?). Section 10.26 does exactly this analysis.

> **In one line:** Start with a decision, a metric and a threshold, then clean, explore, test and communicate, and expect to loop back.

## 10.3 Setting up: Python, uv and notebooks done well

### The project

Use the same tools as in Chapter 1: **uv** to manage Python and packages. Create one project per analysis so its packages and data do not leak into other work.

```bash
# Create the project and add the analysis packages.
uv init food-analysis
cd food-analysis
uv add pandas pyarrow polars duckdb matplotlib seaborn plotly scipy statsmodels streamlit
uv add --dev jupyterlab nbstripout

# Start JupyterLab inside the project's virtual environment.
uv run jupyter lab
```

`pyarrow` is needed for Parquet files and gives pandas faster strings. `statsmodels` adds power calculations and time-series models on top of SciPy. `nbstripout` is explained below.

A clean analysis project looks like this:

```text
food-analysis/
├── pyproject.toml          # dependencies (written by uv add)
├── uv.lock                 # exact versions, commit it
├── data/
│   ├── raw/                # exports exactly as received, never edited
│   └── clean/              # output of clean.py, safe to delete and rebuild
├── notebooks/            # 01-explore.ipynb, 02-experiment.ipynb, ...
├── src/
│   ├── make_data.py        # creates the sample dataset (section 10.4)
│   ├── clean.py            # raw -> clean, reusable functions
│   └── analysis.py         # the final, reproducible analysis
├── app.py                  # Streamlit dashboard (section 10.24)
└── reports/                # figures/ (PNG, HTML) and memo.md
```

Two rules matter most. **Raw data is read-only**: you never edit a file in `data/raw`, so you can always start again. And **anything in `data/clean` can be rebuilt** by running a script, so a mistake is never permanent. Add `data/` to `.gitignore` if it contains personal data, and store it in a protected bucket instead.

### What a notebook is

A **Jupyter notebook** (`.ipynb` file) is a document made of **cells**. A code cell holds Python. A Markdown cell holds text. When you run a code cell, the output (a table, a chart, an error) appears right under it and is saved in the file. Behind the notebook runs a **kernel**: a Python process that keeps all your variables in memory between cells.

> **The problem it solved:** Analysis is a conversation with the data: run a line, look at the result, change it, run it again. A plain script makes you re-run everything from the top each time, and saves no results. In 2001 **Fernando Pérez**, then a physics graduate student, created **IPython**, a better interactive Python shell. Around 2011 the IPython team added a browser-based notebook that mixed code, results and text in one document. In 2014 the language-independent parts became **Project Jupyter**, named after Julia, Python and R. Notebooks became the standard tool for data science, teaching and research.

The kernel is both the strength and the weakness of notebooks. It means you can load a big file once and then explore it for an hour. It also means the state in memory can drift away from the code on the screen.

> **Common mistake:** Trusting a notebook that has hidden state. You run cell 5, then edit cell 3 and run it, then delete cell 4. The variables in memory now come from code that no longer exists, and running the notebook from the top gives a different answer, or an error. Many published notebooks cannot be re-run at all. The fix is a habit: before you share a result, choose **Kernel → Restart Kernel and Run All Cells**. If it does not run cleanly from top to bottom, the result is not ready.

### Notebooks done well

These habits separate a professional notebook from a messy one:

1. **Imports and settings in the first cell.** Every library, every display option, every random seed.
2. **Run top to bottom.** Never depend on running cells out of order.
3. **Move reusable code into `.py` files.** Cleaning functions belong in `src/clean.py`, imported by every notebook. A notebook is for exploring and explaining, not for 300-line functions.
4. **Fix random seeds.** Use `np.random.default_rng(42)` and pass `random_state` to sampling functions, so results repeat.
5. **Strip outputs before committing.** Notebook outputs (tables, base64 images) make Git diffs unreadable and can leak data. Run `uv run nbstripout --install` once in the repo, and Git will remove outputs on each commit.
6. **Write Markdown conclusions.** After each chart, one sentence that says what it shows.
7. **Turn the final version into a script.** The analysis that supports a decision should be a `.py` file that anyone can run with one command.

> **Tip:** VS Code opens `.ipynb` files directly with the same kernel model; select the kernel from the project's `.venv` folder. It also runs "percent scripts": plain `.py` files where `# %%` marks a cell, which keeps Git diffs clean.

> **From the past:** In 2010 the Harvard economists **Carmen Reinhart** and **Kenneth Rogoff** published a paper, "Growth in a Time of Debt", which reported that countries with public debt above 90% of their economic output grew much more slowly. Politicians quoted it in debates about cutting government spending. In 2013 **Thomas Herndon**, a graduate student at the University of Massachusetts Amherst, could not reproduce the result for a class assignment. The authors sent him their spreadsheet, and he found that an Excel formula averaging the countries had left out several rows, along with other choices about which data to include and how to weight it. With the corrections, average growth for high-debt countries changed from about -0.1% to about 2.2%. Reinhart and Rogoff admitted the formula error but argued that their main conclusion still held. The lesson: an analysis that nobody else can re-run cannot be trusted, so keep it in code, from raw data to final number.

> **Looking ahead:** Expect notebooks to become more reproducible by design. **marimo** is a newer notebook tool that stores notebooks as plain `.py` files and re-runs dependent cells automatically when you change one, so hidden state cannot build up. AI assistants are also being built into JupyterLab, VS Code and hosted notebooks, writing pandas code from a plain-English request. The skill that stays valuable is checking that the code does what you asked, which needs exactly the pandas and statistics knowledge in this chapter.

> **In one line:** Use one uv project per analysis, treat raw data as read-only, and only trust a notebook that runs cleanly from top to bottom.

## 10.4 The running dataset: food delivery orders

Real company data is private, so we generate realistic data with a script. The script uses a fixed random seed, so your numbers will match the ones printed in this chapter. It deliberately adds the kinds of dirt you see in real exports: duplicate rows, inconsistent city names, missing values and a sentinel value of 999 that someone used to mean "unknown".

The model behind the data is simple and close to reality. Orders peak at lunch (1 pm) and dinner (8 pm). Weekends (Saturday and Sunday) are busier. Delivery time is preparation time plus travel time, plus extra minutes at dinner rush, at weekends and in Karachi traffic. From 1 March an experiment starts: half the orders use a new **smart dispatch** algorithm that assigns riders better and saves about two and a half minutes. Late orders get cancelled more often, and slow orders get lower ratings.

```python
# src/make_data.py: create a realistic, slightly dirty food delivery dataset.
# Run from the project root: uv run python src/make_data.py
from pathlib import Path

import numpy as np
import pandas as pd

rng = np.random.default_rng(44)          # fixed seed: same data on every machine
out = Path("data/raw")
out.mkdir(parents=True, exist_ok=True)

# 1. Restaurants -------------------------------------------------------------
cities = np.array(["Lahore", "Karachi", "Islamabad"])
cuisines = np.array(["Biryani", "Burgers", "Pizza", "Chinese", "BBQ", "Desserts"])
n_rest = 60
restaurants = pd.DataFrame({
    "restaurant_id": np.arange(1, n_rest + 1),
    "name": [f"Restaurant {i}" for i in range(1, n_rest + 1)],
    "city": rng.choice(cities, n_rest, p=[0.4, 0.4, 0.2]),
    "cuisine": rng.choice(cuisines, n_rest),
    "avg_prep_min": rng.normal(16, 4, n_rest).clip(8, 30).round(1),
})
restaurants.to_csv(out / "restaurants.csv", index=False)

# 2. Order timestamps: 90 days, busy at lunch and dinner ----------------------
n = 60_000
days = pd.date_range("2026-01-01", "2026-03-31", freq="D")
hour_weights = np.array([1, 1, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5,
                         8, 10, 7, 5, 4, 5, 7, 10, 12, 11, 7, 3], dtype=float)
# More orders at weekends (Sat, Sun) and slow growth over the quarter.
day_w = np.where(days.day_of_week >= 5, 1.3, 1.0) * (1 + 0.004 * np.arange(len(days)))
day_idx = rng.choice(len(days), n, p=day_w / day_w.sum())
hour = rng.choice(24, n, p=hour_weights / hour_weights.sum())
minute = rng.integers(0, 60, n)
created = (days[day_idx]
           + pd.to_timedelta(hour, unit="h")
           + pd.to_timedelta(minute, unit="m"))

# 3. Order details -------------------------------------------------------------
rest = restaurants.sample(n, replace=True, random_state=7).reset_index(drop=True)
items = rng.poisson(1.8, n) + 1
subtotal = (items * rng.normal(650, 180, n)).clip(250).round(-1)
distance = rng.gamma(2.0, 1.6, n).clip(0.3, 15).round(2)
peak = np.isin(hour, [19, 20, 21]).astype(float)
weekend = (created.day_of_week >= 5).astype(float)
city_extra = np.where(rest["city"] == "Karachi", 4.0, 0.0)

# The experiment: from 1 March, half the orders use a new "smart dispatch".
in_test = created >= pd.Timestamp("2026-03-01")
variant = np.where(in_test, rng.choice(["control", "smart_dispatch"], n), "none")
dispatch_gain = np.where(variant == "smart_dispatch", -2.5, 0.0)

prep = rng.lognormal(np.log(rest["avg_prep_min"].to_numpy()), 0.25)
travel = distance * 3.2 + rng.normal(6, 3, n)
delivery_min = (prep + travel + 8 * peak + 3 * weekend + city_extra
                + dispatch_gain).clip(10).round(1)

late = delivery_min > 45
cancel_p = np.where(late, 0.09, 0.03)
status = np.where(rng.random(n) < cancel_p, "cancelled", "delivered")
rating = np.clip(np.round(5.2 - 0.05 * delivery_min + rng.normal(0, 0.7, n)), 1, 5)
rating = np.where(rng.random(n) < 0.45, np.nan, rating)      # many people do not rate
rating = np.where(status == "cancelled", np.nan, rating)

orders = pd.DataFrame({
    "order_id": np.arange(100_001, 100_001 + n),
    "created_at": created.strftime("%Y-%m-%d %H:%M:%S"),
    "restaurant_id": rest["restaurant_id"],
    "customer_id": rng.integers(1, 15_001, n),
    "city": rest["city"],
    "items": items,
    "subtotal_pkr": subtotal,
    "delivery_fee_pkr": np.where(distance > 5, 149, 99),
    "payment_method": rng.choice(["cash", "card", "wallet"], n, p=[0.55, 0.25, 0.20]),
    "distance_km": distance,
    "delivery_min": delivery_min,
    "status": status,
    "rating": rating,
    "variant": variant,
}).sort_values("created_at", ignore_index=True)

# 4. Make it dirty, like real exports ------------------------------------------
dirty = rng.random(n)
orders["city"] = orders["city"].astype(object)
orders.loc[dirty < 0.01, "city"] = orders.loc[dirty < 0.01, "city"].str.upper() + " "
orders.loc[(dirty >= 0.01) & (dirty < 0.015), "city"] = None
orders.loc[(dirty >= 0.015) & (dirty < 0.017), "delivery_min"] = 999   # sentinel value
orders.loc[orders["status"] == "cancelled", "delivery_min"] = np.nan
dupes = orders.sample(300, random_state=3)                              # double export
orders = pd.concat([orders, dupes]).sort_values("created_at", ignore_index=True)

orders.to_csv(out / "orders.csv", index=False)
print(f"wrote {len(orders):,} orders and {len(restaurants)} restaurants to {out}/")
```

Run it with `uv run python src/make_data.py`. It prints `wrote 60,300 orders and 60 restaurants to data/raw/`.

`order_id` and `created_at` (local Pakistan time, as text) identify each order. `restaurant_id` and `customer_id` are foreign keys. `city` is Lahore, Karachi or Islamabad, but sometimes upper case with a trailing space, and sometimes missing. `items`, `subtotal_pkr` and `delivery_fee_pkr` describe the basket in rupees. `payment_method` is cash, card or wallet. `delivery_min` is minutes from order to door: empty for cancelled orders, and 999 in a few broken rows. `status` is delivered or cancelled, `rating` is 1 to 5 stars or empty, and `variant` is `none` before March, then `control` or `smart_dispatch`.

> **Note:** Because the data is generated, we know the true answers: Karachi adds 4 minutes, smart dispatch saves 2.5 minutes, and weekends are 30% busier. That is a big advantage for learning. When a statistical method later says "smart dispatch saves between 2.0 and 2.5 minutes", you can check whether it was right. With real data, you never get to see the answer key.

> **In one line:** A seeded generator gives everyone the same realistic, dirty dataset, with known true effects to check our methods against.

## 10.5 pandas basics: Series, DataFrame, index and types

> **The problem it solved:** In 2008 **Wes McKinney** was working at AQR, an investment firm, and kept doing the same data work in Excel, R and hand-written Python: aligning time series by date, filling gaps, grouping and joining tables. Python had fast arrays through NumPy, but no table type with labelled rows and columns, missing values and dates. He built **pandas** (from "panel data") to fill that gap and the firm released it as open source in 2009. pandas made Python a serious tool for data analysis and is now one of the most used Python libraries in the world. pandas 3.0, released in 2026, made two big changes: text columns use a real string type by default, and **Copy-on-Write** is always on (section 10.6 explains why that matters).

### Series and DataFrame

pandas has two main types:

- A **Series** is one column: a NumPy-like array of values plus an **index** of labels, one per value.
- A **DataFrame** is a table: several Series that share the same index, one per column. Each column has one type.

```python
import pandas as pd

fees = pd.Series([99, 149, 99], index=["Lahore", "Karachi", "Islamabad"], name="fee_pkr")
print(fees["Karachi"])          # 149: look up by label
print(fees * 2)                 # maths works on every value at once

cities = pd.DataFrame({"city": ["Lahore", "Karachi"], "riders": [420, 510],
                       "avg_fee": [99.0, 149.0]})
print(cities.dtypes)            # city: str, riders: int64, avg_fee: float64
```

The **index** is the most misunderstood part of pandas. It is not just a row number. It is a set of labels that pandas uses to **align** data. When you add two Series, pandas matches values by label, not by position:

```python
a = pd.Series([10, 20, 30], index=["Lahore", "Karachi", "Islamabad"])
b = pd.Series([1, 2], index=["Karachi", "Lahore"])
print(a + b)
# Islamabad     NaN    (no label in b, so the result is missing)
# Karachi      21.0
# Lahore       12.0
```

> **Analogy:** The index is like the name tags on the detective's evidence bags. When two witnesses each give a list of suspects with times, the detective lines them up by name, not by the order the witnesses happened to speak in. pandas does the same: it lines up rows by their labels before doing any maths.

### Reading the orders file

`read_csv` is the function you will call most. Give it the types you know, instead of letting pandas guess:

```python
import pandas as pd

raw = pd.read_csv(
    "data/raw/orders.csv",
    parse_dates=["created_at"],             # text -> datetime64
    dtype={"payment_method": "category",    # few distinct values -> category
           "status": "category",
           "variant": "category"},
)
print(raw.shape)        # (60300, 14): rows, columns
raw.info()              # column types, non-null counts and memory
print(raw.sample(5, random_state=1))   # 5 random rows: better than head() for spotting dirt
print(raw.describe())   # count, mean, std, min, quartiles, max of numeric columns
```

The first look at any dataset should answer five questions. How many rows and columns? What type is each column? How many values are missing? What are the ranges of numbers? What are the distinct values of text columns?

```python
print(raw.isna().sum())                          # missing values per column
print(raw["city"].value_counts(dropna=False))    # distinct values with counts
print(raw.duplicated().sum())                    # fully duplicated rows: 300
print(raw["delivery_min"].max())                 # 999.0: suspicious
```

Here the first look already finds four problems: 300 duplicate rows, city names in three spellings (`Lahore`, `LAHORE `, missing), a 999 value in `delivery_min`, and missing delivery times. The `value_counts` output shows `Lahore 24778`, `LAHORE 250` and `NaN 308`, among others. Section 10.7 fixes them all.

### Column types (dtypes)

Every column has a **dtype**. Choosing the right one makes code correct and fast:

| dtype | Holds | Notes |
|---|---|---|
| `int64` | Whole numbers | Cannot hold missing values; use `Int64` (capital I) if it must |
| `float64` | Decimal numbers | `NaN` means missing |
| `bool` | True / False | Use `boolean` for True / False / missing |
| `str` | Text | The default text type in pandas 3, backed by PyArrow when installed |
| `category` | Text with few distinct values | Stores each value once plus small integer codes; fast groupby |
| `datetime64[ns]` or `[us]` | Date and time | Add a time zone with `tz_localize` |
| `timedelta64` | Durations | Result of subtracting two datetimes |
| `object` | Any Python object | Slow; usually a sign something was not parsed |

> **Difference:** **`NaN` vs `None` vs `pd.NA`.** `NaN` ("not a number") is a special floating-point value, so it lives in `float64` columns, and any integer column with a missing value is silently turned into floats. `None` is Python's "nothing", and it appears in `object` columns. `pd.NA` is pandas' own missing marker for the nullable types `Int64`, `boolean` and `string`, which keep integers as integers. In all cases, test with `isna()`, never with `== None` or `== np.nan`, because `NaN == NaN` is `False`.

> **In one line:** A DataFrame is a table of typed columns that share an index of labels, and pandas aligns data by those labels.

## 10.6 Selecting and filtering: `[]`, `loc`, `iloc` and `query`

### Columns and rows

```python
# Cleaned in section 10.7; the index is order_id
orders = pd.read_parquet("data/clean/orders.parquet")

orders["city"]                       # one column -> Series
orders[["city", "total_pkr"]]        # list of columns -> DataFrame

orders.loc[100_010]                  # one row by index LABEL (order id 100010)
orders.loc[100_010, "city"]          # one value by label
orders.iloc[0]                       # first row by POSITION
orders.iloc[:5, :3]                  # first 5 rows, first 3 columns, by position
orders.loc[:, "items":"distance_km"] # a range of columns by label (end included)
```

> **Difference:** **`loc` vs `iloc`.** `loc` selects by **label**: index values and column names. `iloc` selects by integer **position**, like a Python list. With `loc`, a slice includes its end (`"a":"c"` includes `"c"`). With `iloc`, a slice excludes its end, like normal Python. When the index is the default `0, 1, 2, ...` both look the same, which hides bugs until you sort or filter and the labels no longer match positions. Use `loc` by default and `iloc` only when you really mean "the third row".

### Boolean masks

To filter rows, build a **boolean mask**: a Series of `True` and `False` with one value per row. Then pass it to `[]` or `loc`.

```python
is_lahore = orders["city"] == "Lahore"                  # Series of True/False
lahore = orders[is_lahore]

# Combine conditions with & (and), | (or), ~ (not). Brackets are required.
big_late = orders[(orders["total_pkr"] > 3000) & orders["is_late"]]
not_cash = orders[~(orders["payment_method"] == "cash")]

# isin and between are clearer than long chains of |
north = orders[orders["city"].isin(["Lahore", "Islamabad"])]
mid_range = orders[orders["distance_km"].between(2, 5)]

# Select rows and columns together
orders.loc[orders["rating"] <= 2, ["city", "delivery_min", "rating"]]
```

`query` lets you write the condition as a string, which is easier to read for long filters. Use `@` to refer to a Python variable:

```python
min_hour = 19
orders.query("city == 'Karachi' and hour >= @min_hour and rating <= 2")
```

> **Common mistake:** Using `and` or `or` instead of `&` and `|`, or forgetting brackets. `orders[orders["city"] == "Lahore" and orders["items"] > 2]` raises "The truth value of a Series is ambiguous", because Python's `and` wants one True or False, not a whole column. And `orders["a"] > 1 & orders["b"] > 2` is parsed as `orders["a"] > (1 & orders["b"]) > 2` because `&` binds tighter than `>`. Always write `(cond1) & (cond2)`.

### Changing values safely: Copy-on-Write

In pandas 3, every selection behaves like a **new copy**. pandas only really copies the memory when you change something, which is why the feature is called **Copy-on-Write**. The result is predictable, but it means the old "chained assignment" style never changes your data:

```python
# WRONG: two steps. The first [] makes a (lazy) copy; the assignment changes the copy.
orders[orders["city"] == "Lahore"]["rating"] = 5   # ChainedAssignmentError warning; no change

# RIGHT: one step with loc[rows, column]
orders.loc[orders["city"] == "Lahore", "rating"] = 5

# RIGHT, and often better: build a new column without changing the original
orders = orders.assign(rating_capped=orders["rating"].clip(upper=4))
```

In older pandas, the wrong version sometimes worked and sometimes printed a `SettingWithCopyWarning`, depending on hidden details of memory layout. Copy-on-Write removed that guesswork: one-step `loc` assignment works, chained assignment never does.

> **In one line:** Select columns with `[]`, rows by label with `loc` and by position with `iloc`, filter with boolean masks joined by `&` and `|`, and assign in one `loc` step.

## 10.7 Cleaning: duplicates, missing values, types, text, categories and dates

Cleaning usually takes more time than everything else in an analysis put together. Doing it in clear, re-runnable functions is what makes the rest trustworthy.

### Duplicates

```python
deduped = raw.drop_duplicates()        # keep the first copy of each identical row
assert deduped["order_id"].is_unique   # 300 duplicate ids are gone
# Same id but different rows (an order updated later)? Keep the latest:
# raw.sort_values("updated_at").drop_duplicates("order_id", keep="last")
```

### Missing values

First ask **why** a value is missing. The answer decides what to do:

| Why it is missing | Example | What to do |
|---|---|---|
| It does not exist | `delivery_min` for a cancelled order | Keep it missing; filter to delivered orders when measuring time |
| The user chose not to give it | `rating` left blank | Keep it missing; never fill with 0 or the mean; report the rating rate |
| A bug or broken export | `city` missing for 0.5% of rows | Recover from another table if possible (join on restaurant), else report and drop |
| A sentinel value | `999` meaning "unknown" | Turn it into a real missing value first |

```python
# Sentinel values must become real missing values, or they ruin every average.
clean = deduped.assign(
    delivery_min=deduped["delivery_min"].mask(deduped["delivery_min"] >= 600)
)
clean["rating"].isna().mean()          # share of orders without a rating (~48%)
clean.dropna(subset=["delivery_min"])  # drop rows only where THIS column is missing
```

`mask(condition)` replaces values where the condition is True with missing. Its opposite, `where(condition)`, keeps values where the condition is True.

> **Common mistake:** Filling missing ratings with 0 or with the average "so the chart looks complete". A 0 drags the average down. The mean makes the data look more certain than it is and hides the fact that almost half of customers never rate. Customers who rate are also different from those who do not: they are often the very happy and the very angry. Report the rating average and the share of orders that have a rating, side by side.

### Text cleaning with `.str`

The `.str` accessor applies string methods to every value in a column:

```python
dirty = pd.Series(["Lahore", "LAHORE ", " karachi", None])
print(dirty.str.strip().str.title().tolist())   # ['Lahore', 'Lahore', 'Karachi', nan]
orders["cuisine"].str.contains("Bir", case=False)   # boolean mask
```

For values that need a lookup rather than a rule (for example `"LHR"` meaning Lahore), use a dictionary with `replace` or `map`.

### Categorical data

A **categorical** column stores each distinct value once and keeps a small integer code per row. For a column such as `city` with three values and 60,000 rows, that saves memory and makes `groupby` faster. Categories can also have an **order**, which makes sorting and comparison follow business meaning instead of the alphabet:

```python
s = pd.Series(pd.Categorical(["small", "large", "medium", "small"],
                             categories=["small", "medium", "large"], ordered=True))
print(s.sort_values().tolist())   # ['small', 'small', 'medium', 'large']
print((s > "small").tolist())     # [False, True, True, False]

# Bin a number into ordered categories
bands = pd.cut(orders["distance_km"], bins=[0, 2, 5, 10, 15],
               labels=["0-2 km", "2-5 km", "5-10 km", "10-15 km"])
```

When you group by a categorical column, pass `observed=True` so pandas only returns categories that actually appear. In pandas 3 this is the default, but writing it makes the intent clear and keeps the code safe on older versions.

### Dates, times and time zones

Dates cause more silent bugs than any other type. Three rules prevent most of them:

1. Parse text into real `datetime64` values at load time (`parse_dates=` or `pd.to_datetime`).
2. Know which time zone the data is in. Server logs are usually UTC. This export is local Pakistan time.
3. Attach the time zone explicitly with `tz_localize`, and convert with `tz_convert`.

```python
ts = pd.to_datetime(pd.Series(["2026-01-01 20:15:00", "2026-03-08 13:05:00"]))
local = ts.dt.tz_localize("Asia/Karachi")    # "these times are Pakistan time"
utc = local.dt.tz_convert("UTC")             # same instants, shown in UTC
print(utc.iloc[0])                           # 2026-01-01 15:15:00+00:00
local.dt.hour, local.dt.day_name()          # [20, 13], ['Thursday', 'Sunday']
(local.iloc[1] - local.iloc[0]).days        # 65: subtracting gives a Timedelta
```

> **Difference:** **`tz_localize` vs `tz_convert`.** `tz_localize("Asia/Karachi")` takes a time with no zone and says which zone it was in. The clock reading stays the same, and the time now knows its zone. `tz_convert("UTC")` takes a time that already knows its zone and shows the same instant in another zone, so the clock reading changes. Localising UTC data as `Asia/Karachi` by mistake shifts every order by five hours, and your "dinner peak" moves to the afternoon.

### The cleaning module

All of this goes into one module, imported by every notebook and by the final analysis. Each step is a small function, and the main function chains them:

```python
# src/clean.py: raw CSV -> typed, clean Parquet.  Run: uv run python src/clean.py
from pathlib import Path

import pandas as pd

RAW = Path("data/raw")
CLEAN = Path("data/clean")


def load_orders(path: Path) -> pd.DataFrame:
    return pd.read_csv(
        path,
        parse_dates=["created_at"],
        dtype={"payment_method": "category", "status": "category", "variant": "category"},
    )


def fix_city(s: pd.Series) -> pd.Series:
    # "LAHORE " -> "Lahore"; missing stays missing
    return s.str.strip().str.title().astype("category")


def clean_orders(df: pd.DataFrame) -> pd.DataFrame:
    return (
        df
        .drop_duplicates()
        .assign(
            city=lambda d: fix_city(d["city"]),
            # 999 was a sentinel for "unknown": make it a real missing value
            delivery_min=lambda d: d["delivery_min"].mask(d["delivery_min"] >= 600),
            created_at=lambda d: d["created_at"].dt.tz_localize("Asia/Karachi"),
        )
        .assign(
            hour=lambda d: d["created_at"].dt.hour,
            weekday=lambda d: d["created_at"].dt.day_name(),
            total_pkr=lambda d: d["subtotal_pkr"] + d["delivery_fee_pkr"],
            # NaN > 45 is False, so cancelled orders count as "not late".
            # Measure lateness on delivered orders only.
            is_late=lambda d: d["delivery_min"] > 45,
        )
        .set_index("order_id")
    )


if __name__ == "__main__":
    CLEAN.mkdir(parents=True, exist_ok=True)
    orders = clean_orders(load_orders(RAW / "orders.csv"))
    assert orders.index.is_unique, "order ids must be unique after cleaning"

    restaurants = pd.read_csv(RAW / "restaurants.csv")
    orders = (orders.reset_index()
              .merge(restaurants[["restaurant_id", "cuisine"]], on="restaurant_id",
                     how="left", validate="many_to_one")
              .set_index("order_id"))
    orders.to_parquet(CLEAN / "orders.parquet")
    print(f"{len(orders):,} clean orders written")      # 60,000 clean orders written
```

The `lambda d:` inside `assign` receives the DataFrame **as it is at that point in the chain**, so the second `assign` can use the `created_at` column that the first one converted. Section 10.9 explains this style.

> **Tip:** End every cleaning script with `assert` checks that state what you believe about the data: ids are unique, prices are positive, dates are inside the export range, every city is one of three values. When next month's export breaks one of those beliefs, the script stops with a clear message instead of producing a wrong chart. Libraries such as **pandera** turn these checks into a schema, like Zod does for TypeScript.

> **In one line:** Clean in re-runnable functions: drop duplicates, turn sentinels into missing values, handle each missing value by its reason, normalise text, use categories, and make time zones explicit.

## 10.8 Grouping, merging and reshaping

### groupby: split, apply, combine

`groupby` is the heart of analysis. It **splits** the rows into groups by one or more keys, **applies** a calculation to each group, and **combines** the results into a new table. It is the same idea as SQL's `GROUP BY` (Volume 1, Chapter 28).

```python
# Named aggregation: the clearest way to build a summary table
by_city = (
    orders
    .groupby("city", observed=True)
    .agg(
        orders=("restaurant_id", "size"),            # row count
        revenue=("total_pkr", "sum"),
        avg_min=("delivery_min", "mean"),
        p90_min=("delivery_min", lambda s: s.quantile(0.9)),
        late_rate=("is_late", "mean"),               # mean of True/False = share True
    )
    .sort_values("revenue", ascending=False)
)
print(by_city.round(2))
#            orders     revenue  avg_min  p90_min  late_rate
# city
# Lahore      24913  47940247.0    37.01     51.5       0.20
# Karachi     20738  40026012.0    39.69     53.8       0.26
# Islamabad   14044  27213116.0    36.51     51.2       0.19

# Several keys give a MultiIndex; reset_index turns it back into columns
orders.groupby(["city", "payment_method"], observed=True)["total_pkr"].sum().reset_index()
```

The mean of a boolean column is the share of `True` values, which is why `late_rate` works. The 90th percentile (`p90_min`) says "nine in ten orders arrive within this many minutes", which matters more to customers than the average.

`groupby` has three other useful methods besides `agg`:

```python
g = orders.groupby("city", observed=True)

# transform: one result PER ROW, aligned to the original rows
orders["city_avg_min"] = g["delivery_min"].transform("mean")
orders["vs_city_avg"] = orders["delivery_min"] - orders["city_avg_min"]

# filter: keep or drop WHOLE groups
busy = orders.groupby("restaurant_id").filter(lambda grp: len(grp) >= 1000)

```

> **Difference:** **`agg` vs `transform` vs `filter`.** `agg` returns **one row per group**: a summary table with three rows for three cities. `transform` returns **one value per original row**, the group's result copied back onto each row, so you can compare each order with its city average. `filter` returns **the original rows**, but only for groups that pass a test, such as restaurants with at least 1,000 orders. In SQL terms: `agg` is `GROUP BY`, `transform` is a window function `OVER (PARTITION BY ...)`, and `filter` is `GROUP BY ... HAVING` joined back to the rows.

### merge: joining tables

`merge` joins two DataFrames on key columns, exactly like SQL joins:

```python
restaurants = pd.read_csv("data/raw/restaurants.csv")

joined = orders.reset_index().merge(
    restaurants,
    on="restaurant_id",
    how="left",                   # keep every order, even with no matching restaurant
    suffixes=("", "_rest"),       # both tables have "city": the restaurant's becomes city_rest
    validate="many_to_one",       # fail if a restaurant id appears twice in restaurants
    indicator=True,               # adds _merge: both / left_only / right_only
)
print(joined["_merge"].value_counts())   # all 60,000 rows are "both"
```

`how` can be `"inner"`, `"left"`, `"right"`, `"outer"` or `"cross"`. The `validate` argument is your protection against the most common join bug: a key that you believed was unique but is not, which silently multiplies rows.

> **Common mistake:** Joining on a key that has duplicates and not noticing that the row count grew. If the restaurants table had two rows for restaurant 7 (an old and a new address), every order from restaurant 7 would appear twice after the join, and revenue would be overstated. Always check `len()` before and after a merge, or pass `validate="many_to_one"` (or `"one_to_one"`) so pandas raises an error instead.

> **Difference:** **`merge` vs `join` vs `concat`.** `merge` joins on columns, like SQL `JOIN`, and is the one to use by default. `DataFrame.join` is a shortcut that joins on the index. `pd.concat` does not match keys at all: it **stacks** DataFrames on top of each other (more rows, for example January and February exports) or side by side (more columns, aligned by index). Use `concat` to combine pieces of the same table, and `merge` to combine different tables.

### Reshaping: pivot_table, melt, crosstab, stack

Data comes in two shapes. **Long** (or tidy) data has one row per observation: one row per order, or per city per measure. **Wide** data spreads one variable across columns, such as one column per city. Charts libraries like Seaborn and Plotly want long data. People reading a report want wide tables.

```python
# Long -> wide: median delivery time, weekday x city
pt = orders.pivot_table(index="weekday", columns="city", values="delivery_min",
                        aggfunc="median", observed=True)
print(pt.round(1))
# city       Islamabad  Karachi  Lahore
# weekday
# Friday          35.0     37.9    35.1
# Monday          34.1     37.4    34.9
# Saturday        37.1     40.6    37.8
# ...

# Counts or shares of two categorical columns
pd.crosstab(orders["city"], orders["payment_method"], normalize="index")

# Wide -> long with melt
wide = by_city[["avg_min", "p90_min"]].reset_index()
long = wide.melt(id_vars="city", var_name="measure", value_name="minutes")  # 6 rows
long.pivot(index="city", columns="measure", values="minutes")   # and back to wide
```

The pivot table already tells a story: Saturday and Sunday are about three minutes slower in every city, and Karachi is about three minutes slower every day.

> **Difference:** **`pivot` vs `pivot_table` vs `crosstab`.** `pivot` only reshapes: it fails if two rows have the same index and column pair. `pivot_table` reshapes **and** aggregates duplicates with a function (mean by default), so it is the one to use on raw data. `crosstab` is a shortcut for counting (or normalising) combinations of two categorical columns. `stack` and `unstack` do the same reshaping on a MultiIndex: `unstack` moves an index level into the columns, `stack` moves it back.

> **In one line:** `groupby` splits, applies and combines; `merge` joins tables on keys and should always be validated; `pivot_table` and `melt` move between long and wide shapes.

## 10.9 Method chaining and pandas performance

### Method chaining

Most pandas methods return a new DataFrame, so you can chain them into one readable pipeline, like a Unix pipe or a SQL query. Wrap the chain in brackets so each step can sit on its own line:

```python
weekly_karachi = (
    orders
    .query("city == 'Karachi' and status == 'delivered'")
    # Monday 00:00 of each order's week, keeping the time zone
    .assign(week=lambda d: d["created_at"].dt.normalize()
            - pd.to_timedelta(d["created_at"].dt.day_of_week, unit="D"))
    .groupby("week")
    .agg(orders=("total_pkr", "size"), avg_min=("delivery_min", "mean"))
    .round(1)
)
```

`assign` adds or replaces columns. Passing a `lambda d: ...` gives it the DataFrame at that step, so it can use columns created earlier in the chain. `pipe(func, **kwargs)` inserts your own function into a chain, for example `orders.pipe(add_commission, rate=0.2)`, where `add_commission` takes a DataFrame and returns a new one.

A chain reads top to bottom like a recipe, and it never leaves half-finished variables (`df2`, `df_final_v3`) lying around the notebook.

### Vectorise instead of looping

pandas is fast when it runs one operation over a whole column in compiled code. It is slow when Python touches each row:

```python
# Slow: a Python function called once per row (about 60,000 calls)
orders["fee_band"] = orders.apply(
    lambda row: "high" if row["delivery_fee_pkr"] > 100 else "low", axis=1)

# Fast: one vectorised operation on the whole column
import numpy as np
orders["fee_band"] = np.where(orders["delivery_fee_pkr"] > 100, "high", "low")

# Several conditions: np.select, or pd.cut for numeric ranges
conditions = [orders["distance_km"] < 2, orders["distance_km"] < 5]
orders["zone"] = np.select(conditions, ["near", "mid"], default="far")
```

On a laptop, the vectorised version is typically a hundred times faster or more. The difference grows with the data.

> **Common mistake:** Looping over rows with `for i, row in df.iterrows():` or `df.apply(..., axis=1)` to compute something that has a vectorised form. It works on 1,000 rows and takes minutes on 10 million. Look for the column-wise form first: arithmetic on columns, `np.where`, `np.select`, `pd.cut`, `.str` and `.dt` methods, `map` with a dictionary, `groupby().transform`. Keep `apply` for logic that truly cannot be expressed that way.

### Memory and size

```python
orders.memory_usage(deep=True).sum() / 1e6     # megabytes, including text

# Smaller numeric types when the range allows it
orders["items"] = orders["items"].astype("int8")      # 1..12 fits easily

# Read only the columns you need
pd.read_csv("data/raw/orders.csv", usecols=["created_at", "city", "subtotal_pkr"])

# Use PyArrow for parsing and storage (faster CSV reading, compact strings)
pd.read_csv("data/raw/orders.csv", engine="pyarrow", dtype_backend="pyarrow")
# A file bigger than memory: pd.read_csv(..., chunksize=10_000) returns pieces to loop over
```

A practical size guide for pandas: up to a few million rows, anything works. From about 10 million rows, or when the data is a good fraction of your RAM, pandas starts to struggle, because it runs on one CPU core and often makes temporary copies. That is when Polars and DuckDB, covered next, become the better tools.

> **In one line:** Write pandas as readable chains, replace row loops with vectorised column operations, and choose small dtypes and only the columns you need.

## 10.10 Polars: fast DataFrames with a query engine

> **The problem it solved:** pandas was designed in 2008 for one CPU core and data that fits comfortably in memory. Its API also grew over many years, so there are several ways to do most things, and some of them are slow. In 2020 **Ritchie Vink**, a Dutch engineer, started **Polars**, a DataFrame library written in Rust and built on the **Apache Arrow** memory format. Polars runs operations on all CPU cores, and it has a **lazy** mode in which you describe the whole query first and Polars optimises it before running it, the way a database plans a SQL query. Polars reached version 1.0 in 2024 and is now a common choice for data too big or too slow for pandas.

### Expressions

Polars code is built from **expressions**: descriptions of a calculation on columns, such as `pl.col("delivery_min").mean()`. You pass expressions to a few verbs: `select`, `with_columns`, `filter`, `group_by().agg()` and `sort`. There is no index, and no `loc` or `iloc`.

```python
import polars as pl

orders = pl.read_parquet("data/clean/orders.parquet")

by_city = (
    orders
    .filter(pl.col("status") == "delivered")
    .with_columns(
        (pl.col("delivery_min") > 45).alias("late"),     # new column from an expression
    )
    .group_by("city")
    .agg(
        pl.len().alias("orders"),
        pl.col("delivery_min").mean().alias("avg_min"),
        pl.col("delivery_min").quantile(0.9).alias("p90_min"),
        pl.col("late").mean().alias("late_rate"),
    )
    .sort("avg_min", descending=True)
)
print(by_city)
```

The output is a table with `city`, `orders`, `avg_min`, `p90_min` and `late_rate`, with Karachi first. Note that the missing city appears as its own `null` group: Polars, like SQL, keeps nulls as a group unless you filter them out.

Conditional columns use `pl.when(cond).then(value).otherwise(other)`. Window functions use `.over("city")`, which is Polars' version of pandas' `transform`: `pl.col("delivery_min").mean().over("city")` puts each city's average on every row.

### Lazy mode

`pl.read_csv` reads the whole file now (eager). `pl.scan_csv` or `pl.scan_parquet` returns a **LazyFrame**: nothing is read until you call `collect()`. In between, Polars builds a query plan and optimises it. It reads only the columns the query uses (**projection pushdown**) and applies filters while reading (**predicate pushdown**).

```python
lazy = (
    pl.scan_csv("data/raw/orders.csv", try_parse_dates=True)
    .filter(pl.col("status") == "delivered")
    .with_columns(pl.col("city").str.strip_chars().str.to_titlecase())
    .group_by("city", "payment_method")
    .agg(pl.col("subtotal_pkr").sum().alias("revenue"))
    .sort("revenue", descending=True)
)
print(lazy.explain())      # the optimised plan: "PROJECT 4/14 COLUMNS", "SELECTION: ..."
result = lazy.collect()    # now it runs, on all cores
```

The plan printed by `explain()` shows that Polars reads only 4 of the 14 columns and applies the status filter during the scan. On a 10 GB file, that is the difference between minutes and seconds. For files bigger than memory, Polars can also run the plan in a **streaming** mode that processes the data in batches, and `sink_parquet` writes the result to disk without holding it all in memory.

> **Difference:** **pandas vs Polars.** pandas has an index, a huge ecosystem (every plotting, statistics and ML library accepts it) and many ways to do each thing. It runs mostly on one core and executes every line at once. Polars has no index, a smaller and more consistent API built on expressions, runs on all cores, and can plan a whole query lazily. Choose pandas for small and medium data, for exploration, and when a library needs it. Choose Polars for big files, heavy pipelines and production data jobs. Converting is one call: `df.to_pandas()` and `pl.from_pandas(df)`.

> **Real-world example:** A payments app like **JazzCash** or **Easypaisa** could produce tens of millions of wallet transactions a day. A daily job that flags unusual activity (for example, a wallet that suddenly sends money to 40 new numbers in an hour) has to group and window over all of them. In pandas the job might need a very large machine and still be slow. A Polars lazy query over Parquet files, reading only the columns it needs and using all cores, could run the same job on a normal server. The flagged accounts go to a fraud team or to a model (Chapter 3), not straight to an automatic block.

> **In one line:** Polars is a multi-core DataFrame library built on expressions and lazy query plans, best for big data and production pipelines.

## 10.11 DuckDB: SQL directly on files

Volume 1, section 37.4 introduced **DuckDB** as an in-process analytical database: a column store that runs inside your Python process, with no server. For data science it has one killer feature: you can run SQL **directly on CSV and Parquet files**, and on pandas and Polars DataFrames that are already in memory.

```python
import duckdb

# SQL on a CSV file, with no import step. DuckDB detects columns and types itself.
print(duckdb.sql("""
    SELECT trim(upper(city)) AS city,
           count(*)          AS orders,
           round(avg(delivery_min), 1) AS avg_min
    FROM 'data/raw/orders.csv'
    WHERE status = 'delivered' AND delivery_min < 600
    GROUP BY ALL
    ORDER BY orders DESC
"""))
# LAHORE 23908 36.9, KARACHI 19798 39.6, ISLAMABAD 13551 36.6, NULL 288 37.4

duckdb.sql("DESCRIBE SELECT * FROM 'data/raw/orders.csv'").show()   # detected types
```

`GROUP BY ALL` is a DuckDB shortcut that groups by every column that is not an aggregate. DuckDB's SQL is close to PostgreSQL's, so everything from Volume 1, Chapter 28 (joins, CTEs, window functions) works.

### DuckDB and DataFrames together

DuckDB can query a pandas or Polars DataFrame by its Python variable name, and return results as either:

```python
import duckdb
import pandas as pd

orders = pd.read_parquet("data/clean/orders.parquet")

slowest = duckdb.sql("""
    SELECT cuisine, quantile_cont(delivery_min, 0.9) AS p90
    FROM orders                    -- the pandas DataFrame above
    WHERE status = 'delivered'
    GROUP BY cuisine
    ORDER BY p90 DESC
""").df()                          # .df() -> pandas, .pl() -> Polars, .fetchall() -> tuples
```

This lets you mix tools freely: SQL for joins and windows, pandas for plotting and statistics.

### A database file and parameters

```python
import duckdb

con = duckdb.connect("data/analytics.duckdb")      # a single file, like SQLite
con.execute("CREATE OR REPLACE TABLE orders AS SELECT * FROM 'data/clean/orders.parquet'")

city = "Lahore"                                     # parameters with ?: never paste input
late = con.execute("SELECT count(*) FROM orders WHERE city = ? AND is_late", [city]).fetchall()
con.close()
```

Volume 1, section 37.4 shows window functions and exporting tables to Parquet with `COPY ... TO`. Adding `PARTITION_BY (month)` to the `COPY` options writes one folder of Parquet files per month, and `read_parquet('dir/*/*.parquet', hive_partitioning = true)` reads them back with the folder name as a column.

> **Difference:** **pandas vs DuckDB vs PostgreSQL for analysis.** pandas holds data in memory and is best for interactive exploration, plotting and statistics on data that fits in RAM. DuckDB is an analytical SQL engine inside your process: it reads files directly, uses all cores, can work on data bigger than memory, and is ideal for heavy joins and aggregations in notebooks and scripts. PostgreSQL is a server and the source of truth for your app (Volume 1, Chapter 29); run small analytical queries on a read replica, but do not run heavy scans on the production primary. A common workflow is: export from PostgreSQL to Parquet, analyse with DuckDB and pandas.

> **Tip:** DuckDB can read straight from PostgreSQL with its `postgres` extension (`ATTACH 'dbname=shop host=...' AS pg (TYPE postgres)`), and from Parquet files in S3 with the `httpfs` extension. For a quick analysis of production data, attach a **read replica** with a read-only user, copy the tables you need into a local Parquet file once, and work on that copy.

> **In one line:** DuckDB runs fast analytical SQL on CSV files, Parquet files and DataFrames inside your Python process, with no server.

## 10.12 File formats: CSV, JSON, JSON Lines and Parquet

### The formats

| Format | Shape | Types kept? | Size | Read speed | Best for |
|---|---|---|---|---|---|
| CSV | Rows of text separated by commas | No, everything is text | Large | Slow | Exchange with spreadsheets and other teams |
| JSON | Nested objects and arrays | Partly (string, number, bool, null) | Very large | Slow | API responses, nested config |
| JSON Lines (`.jsonl`) | One JSON object per line | Partly | Large | Medium, streamable | Logs, event exports, LLM datasets |
| Parquet | Columns, compressed, with a schema | Yes, including dates and decimals | Small | Fast | Analysis, data lakes, anything you read more than once |
| Excel (`.xlsx`) | Sheets of cells | Partly | Medium | Slow | Sharing with business users only |

> **The problem it solved:** Row-based text files are simple, but an analytical query that needs 3 of 50 columns must still read every byte of every row, and parse numbers from text each time. In 2010 Google published the **Dremel** paper, describing how it stored nested data column by column for fast analytical queries. In 2013 engineers at **Twitter** and **Cloudera** released **Parquet**, an open columnar file format based on those ideas, for the Hadoop ecosystem. It became an Apache project and is now the standard file format for analytical data, read by pandas, Polars, DuckDB, Spark, ClickHouse and every cloud warehouse.

### What Parquet gives you

A Parquet file stores data **by column**, in blocks called **row groups**. Each column chunk is encoded and compressed (similar values next to each other compress very well), and the file footer holds the **schema** and statistics such as the minimum and maximum of each column in each row group. That gives four advantages:

1. **Types are kept.** A datetime with a time zone stays a datetime with a time zone. A category stays a category. No guessing on load.
2. **Small files.** Our 60,300-row orders CSV is about 5.4 MB. The same data as Parquet with zstd compression is about 0.8 MB.
3. **Read only what you need.** Reading 3 columns reads only those 3 column chunks.
4. **Skip what you do not need.** A filter such as `created_at >= '2026-03-01'` can skip whole row groups whose maximum date is earlier, using the footer statistics.

```python
import pandas as pd

orders = pd.read_parquet("data/clean/orders.parquet")                    # all columns
subset = pd.read_parquet("data/clean/orders.parquet", columns=["city", "total_pkr"])

orders.to_parquet("data/clean/orders.parquet", compression="zstd")    # write
orders.to_json("data/clean/orders.jsonl", orient="records", lines=True, date_format="iso")
pd.read_json("data/clean/orders.jsonl", lines=True)   # dates come back in UTC: zone lost
```

> **Difference:** **CSV vs Parquet.** CSV is plain text that any tool, including a spreadsheet and a human, can open; it stores no types, so every reader must guess them again, and it is large and slow to parse. Parquet is a binary, compressed, columnar format with a built-in schema; humans cannot read it in a text editor, but every data tool reads it quickly and gets the types exactly right. Use CSV at the edges (receiving an export, sending a file to a client) and Parquet for everything in between.

> **Common mistake:** Letting CSV readers guess the types of identifiers. A phone number such as `03001234567` becomes the integer `3001234567` and loses its leading zero. A long id becomes a float and loses its last digits. A product code `1E5` becomes the number 100000. Read id-like columns as text with `dtype={"phone": "string", "sku": "string"}`, and never open an important CSV in Excel and save it again, because Excel converts such values too.

> **From the past:** In early October 2020, **Public Health England** announced that 15,841 positive COVID-19 test results from late September and early October had not been passed to the contact-tracing system on time. Test labs sent results as CSV files, and part of the process loaded them into Excel using the old `.xls` file format, which has a hard limit of 65,536 rows per sheet. Each test used several rows, so when a file grew too long, the extra results were silently cut off. Thousands of contacts of infected people were traced days late. The quick fix was to split the data into smaller files. The real lesson is to use formats and tools without silent limits for important data, and to check that row counts in equal row counts out.

> **Looking ahead:** Expect the tools to keep converging on **Apache Arrow**, a standard in-memory column format. pandas 3 already stores text in Arrow-backed strings when PyArrow is installed, Polars and DuckDB use Arrow internally, and they can pass data to each other without copying. On disk, open **table formats** such as Apache Iceberg, Delta Lake and DuckDB's DuckLake add transactions and versioning on top of folders of Parquet files. Learning Parquet and Arrow well now prepares you for whichever engine your future team uses.

> **In one line:** Use CSV only at the edges, read ids as text, and store everything you analyse as typed, compressed, columnar Parquet.

## 10.13 Data visualisation with Matplotlib

> **The problem it solved:** Tables of numbers hide patterns that the eye sees at once in a picture. In 1786 the Scottish engineer **William Playfair** published the first line and bar charts of economic data, and in 1801 he added the pie chart. In the 1850s **Florence Nightingale** used her "rose" diagrams to show the British government that far more soldiers in the Crimean War died of preventable disease than of wounds, and the charts helped win reforms in army hospitals. For Python, the neuroscientist **John Hunter** released **Matplotlib** in 2003, because he wanted MATLAB-style plotting in an open-source language. Matplotlib became the foundation that Seaborn, the pandas `.plot()` method and many other libraries are built on.

### The anatomy of a Matplotlib chart

To control Matplotlib you need to know three objects:

```text
 Figure: the whole image (the canvas, its size and DPI)
 ┌──────────────────────────────────────────────────────────┐
 │  Axes: one plot area, with its own data and coordinates  │
 │  ┌────────────────────────────────────────────────────┐  │
 │  │ Title                                    Legend    │  │
 │  │  ▲                                                 │  │
 │  │  │ y-axis (Axis object: ticks, tick labels, limits)│  │
 │  │  │         ╭─╮      ╭──╮   ← Line2D artist          │  │
 │  │  │   ╭─────╯ ╰──────╯  ╰──                          │  │
 │  │  └──────────────────────────────►                  │  │
 │  │              x-axis, with its label                │  │
 │  └────────────────────────────────────────────────────┘  │
 └──────────────────────────────────────────────────────────┘
```

- The **Figure** is the whole image. It can hold one or many Axes.
- An **Axes** (note the "es") is one plot: the area with data, an x-axis, a y-axis, a title and a legend. Most of your code calls methods on an Axes.
- An **Axis** is one of the number lines of an Axes, with its ticks and labels.
- Everything drawn (lines, bars, text) is an **Artist**.

> **Difference:** **The pyplot interface vs the object-oriented interface.** `plt.plot(...)`, `plt.title(...)` is the quick, MATLAB-style interface: it draws on "the current" Axes, which Matplotlib tracks for you. It is fine for a one-line look in a notebook. The object-oriented interface starts with `fig, ax = plt.subplots()` and calls `ax.plot(...)`, `ax.set_title(...)`. It says exactly which Axes you mean, so it works with several plots, in functions and in scripts. Use the object-oriented style for anything you keep.

### A clean line chart

```python
import matplotlib.pyplot as plt
import pandas as pd

orders = pd.read_parquet("data/clean/orders.parquet")
daily = orders.set_index("created_at").resample("D").size()     # orders per day

fig, ax = plt.subplots(figsize=(9, 4), layout="constrained")    # size in inches
ax.plot(daily.index, daily.to_numpy(), color="#bbbbbb", linewidth=1, label="Orders per day")
ax.plot(daily.index, daily.rolling(7).mean().to_numpy(), color="#8a5a35", linewidth=2.5,
        label="7-day average")

ax.set_title("Daily orders grew slowly; weekends are the peaks", loc="left")
ax.set_xlabel("Date")
ax.set_ylabel("Orders")
ax.set_ylim(bottom=0)                            # start the y-axis at zero
ax.spines[["top", "right"]].set_visible(False)  # remove chart junk
ax.legend(frameon=False)

fig.savefig("reports/figures/daily_orders.png", dpi=150)
plt.close(fig)                                   # free memory in long scripts
```

Each line does one job. `layout="constrained"` stops labels from being cut off. The title states the finding, not just the topic. The raw daily line is pale and the 7-day average is strong, so the eye follows the trend first.

### Several plots in one figure

`fig, axes = plt.subplots(1, 3, sharey=True)` returns an array of three Axes; loop over it with `zip(axes, cities)` and draw one city's histogram on each. `sharey=True` puts all three on the same y scale, so their heights can be compared honestly. These small repeated charts are called **small multiples**, and they are often clearer than one crowded chart with three colours. Seaborn's `relplot` and `displot` (next section) draw them in one call.

> **Tip:** In a notebook, `orders["total_pkr"].plot(kind="hist")` and `daily.plot()` call Matplotlib through pandas and are the fastest way to take a first look. Switch to explicit `fig, ax` code when the chart goes into a report.

> **In one line:** A Matplotlib Figure holds Axes; call methods on an Axes object, give every chart a title that states the finding, and use small multiples instead of crowding.

## 10.14 Seaborn and Plotly

### Seaborn: statistical plots in one line

**Seaborn**, created by **Michael Waskom**, sits on top of Matplotlib. It takes a long-format DataFrame and column names, and it handles grouping, colours, legends and statistical summaries for you. Every Seaborn function returns a Matplotlib Axes (or a grid of them), so you can still adjust it with Matplotlib calls.

```python
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

sns.set_theme(style="whitegrid")
orders = pd.read_parquet("data/clean/orders.parquet")
delivered = orders[orders["status"] == "delivered"]
sample = delivered.sample(3000, random_state=1)     # fewer points: readable scatter plots
# Run each chart in its own notebook cell, or call plt.figure() before each one,
# otherwise they draw on top of each other in the same Axes.

# Distribution of one variable, per group
ax = sns.histplot(data=delivered, x="delivery_min", hue="city",
                  element="step", stat="density", common_norm=False)

# Compare groups: box plot (median, quartiles, outliers); sns.violinplot shows the shape
ax = sns.boxplot(data=delivered, x="city", y="delivery_min",
                 order=["Islamabad", "Lahore", "Karachi"])

# Relationship between two numbers, with a fitted line and its uncertainty band
ax = sns.regplot(data=sample, x="distance_km", y="delivery_min",
                 scatter_kws={"alpha": 0.2})

# Mean per group with a 95% confidence interval (section 10.19)
ax = sns.barplot(data=delivered, x="cuisine", y="delivery_min", errorbar=("ci", 95))

# Cumulative distribution: "what share of orders arrive within x minutes?"
ax = sns.ecdfplot(data=delivered, x="delivery_min", hue="city")

# Heat map of a pivot table: when is delivery slowest?
heat = delivered.pivot_table(index="weekday", columns="hour", values="delivery_min",
                             aggfunc="mean")
ax = sns.heatmap(heat, cmap="rocket_r")

# Small multiples with one call: one scatter plot per city
grid = sns.relplot(data=sample, x="distance_km", y="delivery_min", col="city",
                   kind="scatter", alpha=0.3, height=3)
grid.savefig("reports/figures/distance_vs_time.png", dpi=150)
plt.close("all")
```

Use `stat="density"` with `common_norm=False` when groups have different sizes. Otherwise the biggest city's histogram is simply taller, and you compare counts instead of shapes.

A **correlation heat map** is a fast first look at how numeric columns move together (section 10.22 explains correlation):

```python
corr = delivered[["items", "subtotal_pkr", "distance_km", "delivery_min", "rating"]].corr()
ax = sns.heatmap(corr, annot=True, fmt=".2f", cmap="vlag", vmin=-1, vmax=1)
```

It shows `distance_km` and `delivery_min` at about +0.6, and `delivery_min` and `rating` at about -0.6: longer trips take longer, and slower orders get worse ratings.

### Plotly: interactive charts

**Plotly** draws charts in the browser with JavaScript, so users can hover over a point to see its values, zoom into a range and click legend items to hide a series. `plotly.express` has a Seaborn-like API: one function per chart type, a DataFrame and column names.

```python
import pandas as pd
import plotly.express as px

orders = pd.read_parquet("data/clean/orders.parquet")
delivered = orders[orders["status"] == "delivered"]

by_hour = (delivered.groupby(["hour", "city"], observed=True)["delivery_min"]
           .mean().reset_index())
fig = px.line(by_hour, x="hour", y="delivery_min", color="city",
              title="Dinner rush adds about 8 minutes in every city",
              labels={"delivery_min": "Average minutes", "hour": "Hour of day"})
fig.write_html("reports/figures/by_hour.html", include_plotlyjs="cdn")   # one shareable file
fig.show()                                                               # in a notebook

# Hover shows the extra columns for each point
fig = px.scatter(delivered.sample(4000, random_state=2), x="distance_km", y="delivery_min",
                 color="city", hover_data=["restaurant_id", "cuisine", "total_pkr"],
                 opacity=0.5)
```

`write_html` creates a self-contained page that you can email or host, and `include_plotlyjs="cdn"` keeps it small by loading Plotly's JavaScript from the internet. Plotly charts also plug straight into Streamlit dashboards (section 10.24).

> **Difference:** **Matplotlib vs Seaborn vs Plotly.** Matplotlib gives full control over every pixel and produces static images for reports, papers and slides; it is verbose. Seaborn is a layer on Matplotlib for statistical charts from DataFrames: distributions, group comparisons, regression lines and small multiples in one line each. Plotly produces interactive browser charts with hover and zoom, ideal for dashboards and for exploring many points. A common combination: Seaborn for exploring, Matplotlib tweaks for the final report image, Plotly for anything a user will interact with.

> **In one line:** Seaborn draws statistical charts from long DataFrames in one line, and Plotly makes interactive browser charts for dashboards and sharing.

## 10.15 Choosing the right chart, and the mistakes that mislead

### Start from the question

Choose a chart by the question it answers, not by what looks impressive:

| Question | Good chart | Avoid |
|---|---|---|
| How does a value change over time? | Line chart | Bar chart with hundreds of bars, pie per month |
| How do a few categories compare? | Bar chart (sorted), dot plot | Pie with many slices, 3D bars |
| What does the distribution look like? | Histogram, box plot, ECDF | Only a mean |
| How do distributions compare across groups? | Box plots, violin plots, small multiples of histograms | Overlapping histograms of 6 groups |
| Is there a relationship between two numbers? | Scatter plot, with a trend line | Line chart joining unrelated points |
| What is the share of a whole? | Stacked bar, or a pie with two or three slices | Pie with ten slices |
| Two categories by a number (hour × weekday)? | Heat map | Ten-line spaghetti chart |
| Where does it happen? | Map (choropleth or points) | A table of 200 place names |

### Common chart mistakes

1. **A bar chart whose y-axis does not start at zero.** Bars show size by their length, so cutting the axis makes a 3% difference look like a 300% difference. Line charts may zoom in, because they show change, not size; say so on the axis.
2. **Two different y-axes on one chart.** You can make any two lines look related by choosing the scales. Use two charts stacked vertically with a shared x-axis.
3. **Pie charts with many slices.** People compare lengths well and angles badly. Use a sorted bar chart.
4. **Rainbow colour maps.** They create false boundaries and are unreadable for colour-blind readers. Use a sequential map (light to dark) for amounts, and a diverging map (blue, white, red) for values around a middle such as zero.
5. **3D effects, shadows and decorations.** They distort the data and add nothing. This is what the designer **Edward Tufte** called "chart junk".
6. **Averages without spread.** A bar of means hides whether the groups overlap almost completely. Show a box plot or confidence intervals.
7. **Partial periods.** The last bar of "this month" is low because the month is not over. Mark it or drop it.
8. **Too many points drawn solid.** 60,000 opaque dots become one blob. Use transparency, a sample, or a 2D histogram or heat map.

> **From the past:** On the night before the launch of the space shuttle **Challenger** in January 1986, engineers at Morton Thiokol, the company that made the rocket boosters, argued that the rubber O-ring seals might fail in the very cold weather forecast for the morning. Their charts showed damage on some earlier flights, but they were hard to read and did not plot the damage of every flight against the temperature at launch. NASA managers were not convinced, and Challenger launched in freezing temperatures. It broke apart 73 seconds after take-off, killing all seven crew members; the investigation found that an O-ring seal had failed. The statistician and designer **Edward Tufte** later argued that one simple scatter plot of O-ring damage against temperature, including the flights with no damage, would have shown the danger clearly. A chart is part of the argument: if it does not show the comparison that matters, the right conclusion can lose.

> **Common mistake:** Making a chart for yourself and showing it to someone else unchanged. Your exploration chart has default axis labels such as `delivery_min`, no units, a title that says "plot", and five colours that you understand because you wrote the code. Before a chart leaves your notebook: write a title that states the finding, label the axes in plain words with units, remove what does not support the message, and use colour to highlight the one thing that matters.

> **Real-world example:** A **university LMS** shows teachers a dashboard of exam results. A 3D pie chart of grade shares per course looks impressive and tells them little. A better design: one box plot per course on the same axis (comparing spread, not just averages), a line chart of average score per assignment over the term, with this year and last year side by side, and a heat map of students by week showing who stopped logging in. That last chart lets a teacher contact students at risk of failing before the final exam.

> **In one line:** Pick the chart from the question, start bars at zero, show spread and not just averages, and write titles that state the finding.

## 10.16 Descriptive statistics

Descriptive statistics summarise data with a few numbers. They answer "what is typical?" and "how spread out is it?". Chapter 2 introduced the mean, variance and standard deviation. Here we use them on real-looking data and add the tools that matter in practice.

### The centre: mean, median, mode

- The **mean** is the sum divided by the count. It uses every value, so one extreme value moves it.
- The **median** is the middle value when the data is sorted: half the values are below it. Extreme values barely move it.
- The **mode** is the most common value. It is useful for categories (the most common payment method) and almost useless for continuous measurements.

```python
import pandas as pd

orders = pd.read_parquet("data/clean/orders.parquet")
minutes = orders.loc[orders["status"] == "delivered", "delivery_min"].dropna()

print(minutes.mean())      # 37.8
print(minutes.median())    # 36.8
print(orders["payment_method"].mode().iloc[0])    # 'cash'

money = orders["total_pkr"]
print(money.mean(), money.median())    # about 1929 vs 1739: a long tail of big orders
```

For order values, the mean (Rs 1,929) is well above the median (Rs 1,739), because a few large family and office orders pull the mean up. The median is the better answer to "what does a typical order cost?". The mean is the better answer to "how much revenue will 10,000 orders bring?", because revenue is a sum.

> **Difference:** **Mean vs median.** The mean is the "fair share" value: if every order were the same size, each would be the mean. It is what you need for totals and for most statistical tests. The median is the "typical" value: half above, half below. It is what you should report for skewed data such as prices, salaries, waiting times and house sizes, because a few huge values do not drag it. When the mean and median are far apart, report both, and say why.

### The spread: range, variance, standard deviation, percentiles

```python
print(minutes.std())                      # 11.0: standard deviation
print(minutes.var())                      # 121.9: variance = std squared
print(minutes.quantile([0.25, 0.5, 0.75, 0.9, 0.99]))
# 0.25    30.0
# 0.50    36.8
# 0.75    44.4
# 0.90    52.4
# 0.99    68.7

q1, q3 = minutes.quantile([0.25, 0.75])
iqr = q3 - q1                             # interquartile range: the middle 50%
print(minutes.describe())                 # count, mean, std, min, quartiles, max
print(minutes.skew())                     # 0.6: positive = a longer tail to the right
```

- The **standard deviation** is roughly "how far a typical value is from the mean", in the same units as the data (minutes). Its square, the **variance**, is used inside formulas.
- A **percentile** (or quantile) says "p% of values are below this". The 50th percentile is the median. The 90th and 99th percentiles (**p90**, **p99**) describe the slow tail. They are how engineers already measure API latency, and they are how you should measure delivery time: customers remember the slow orders.
- The **interquartile range** (IQR) is the distance between the 25th and 75th percentiles. Unlike the standard deviation, it ignores extreme values.
- **Skewness** measures how lopsided the distribution is. Waiting times, prices and incomes are usually skewed to the right.

### Outliers

An **outlier** is a value far from the rest. It can be an error (the 999 sentinel), or a real and important event (a rider who got lost for two hours). Two simple rules flag candidates:

```python
# Tukey's rule (the one behind box plot whiskers): beyond 1.5 IQR from the quartiles
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
tukey_outliers = minutes[(minutes < low) | (minutes > high)]
print(len(tukey_outliers) / len(minutes))    # about 1.5% of orders
# The z-score rule flags values more than 3 standard deviations from the mean (~0.7% here)
```

Flagging is not deleting. Look at the flagged rows, find out why they are extreme, and then decide. Delete clear errors. Keep real extremes, and if they distort an average, report the median or a p90 alongside it.

> **Real-world example:** A **hospital** reports that the average wait in its emergency department is 48 minutes. The median is 25 minutes, and the p90 is 2 hours 30 minutes. The average hides two very different stories: most patients are seen quickly, while one in ten waits a very long time, usually at night when fewer doctors are on shift. A dashboard with the median and p90 per hour of the day shows the problem and points to the fix (more night staff), where the single average only says "48 minutes, roughly fine".

> **Common mistake:** Averaging averages. If Lahore's restaurants average 37 minutes over 25,000 orders and a small new city averages 30 minutes over 200 orders, the overall average is not (37 + 30) / 2 = 33.5. It is close to 37, because almost all orders are in Lahore. Compute overall figures from the raw rows, or weight each group's average by its count.

> **In one line:** Report the median and percentiles for skewed data, the mean for totals, the spread alongside the centre, and investigate outliers before deleting them.

## 10.17 Probability distributions

A **probability distribution** describes how likely each possible value of a random quantity is. Choosing the right one lets you answer questions such as "how many orders will a restaurant get in the next hour?" or "how unusual is this result?" with a formula instead of a guess.

Chapter 2 introduced probability. This section uses `scipy.stats`, where every distribution has the same methods:

| Method | Question it answers |
|---|---|
| `pmf(k)` / `pdf(x)` | How likely is exactly k (discrete), or how dense is the probability at x (continuous)? |
| `cdf(x)` | What is the probability of a value up to x? |
| `sf(x)` | What is the probability of a value above x? (1 minus cdf, but more precise) |
| `ppf(q)` | Which value has a share q of the probability below it? (inverse of cdf) |
| `rvs(size=...)` | Draw random samples |
| `mean()`, `std()` | The distribution's mean and standard deviation |

### The normal distribution

The **normal** (or Gaussian) distribution is the symmetric bell curve. It is described by its mean (centre) and standard deviation (width). About 68% of values fall within one standard deviation of the mean, 95% within two, and 99.7% within three. Heights, measurement errors and, most importantly, **averages of many values** (section 10.18) tend to be normal.

```python
from scipy import stats

# If delivery times were normal with mean 37.8 and std 11.0 ...
print(stats.norm.sf(45, loc=37.8, scale=11.0))     # 0.256: share above 45 min
print(stats.norm.ppf(0.95, loc=37.8, scale=11.0))  # 55.9: the 95th percentile

# The 68-95-99.7 rule, from the standard normal (mean 0, std 1)
for k in (1, 2, 3):
    print(k, stats.norm.cdf(k) - stats.norm.cdf(-k))   # 0.683, 0.954, 0.997
```

The real data has 23.2% of delivered orders above 45 minutes, and a 95th percentile of 57.6 minutes. The normal model is close but not exact, because real delivery times are skewed to the right: they cannot go below about 10 minutes but can stretch to two hours. A model is a useful simplification. Always check it against the data.

### The binomial distribution

The **binomial** distribution counts successes in a fixed number of independent yes-or-no trials, each with the same probability. "Out of 20 orders, how many get cancelled, if each has a 5% chance?"

```python
# 20 orders, each cancelled with probability 0.05
print(stats.binom.pmf(3, n=20, p=0.05))   # 0.060: exactly 3 cancellations
print(stats.binom.sf(2, n=20, p=0.05))    # 0.075: 3 or more cancellations
print(stats.binom.mean(20, 0.05))         # 1.0 expected cancellation
```

A restaurant with 3 cancellations in its last 20 orders is unusual (about 7.5% chance by luck alone) but not proof of a problem. With 6 out of 20 it would be very hard to explain by chance.

### The Poisson distribution

The **Poisson** distribution counts events in a fixed time or space when they happen independently at a steady average rate: orders per hour, support tickets per day, typos per page. It has one parameter, the average rate, often written λ (lambda). A key property: its variance equals its mean.

```python
# A restaurant averages 12 orders per dinner hour.
print(stats.poisson.pmf(15, mu=12))     # 0.072: exactly 15 orders
print(stats.poisson.sf(19, mu=12))      # 0.021: 20 or more orders
print(stats.poisson.ppf(0.99, mu=12))   # 21: enough capacity for 99% of hours
```

Planning for the average (12 orders) means the kitchen is overloaded in almost half of all hours. Planning for the 99th percentile (21 orders) means it copes in 99 hours out of 100.

Check the model against the data. Lahore's 8 pm hour has a mean of 31.5 orders but a variance of about 60, roughly double. The Poisson rule (variance equals mean) is broken because weekend evenings are busier than weekday evenings: the data mixes two different rates. Model weekdays and weekends separately, and each group fits much better. This kind of **overdispersion** is very common in real counts.

> **Difference:** **PMF vs PDF.** A discrete distribution (binomial, Poisson) has a **probability mass function**: `pmf(3)` is the real probability of exactly 3. A continuous distribution (normal, exponential) has a **probability density function**: `pdf(37.8)` is a density, not a probability, because the chance of exactly 37.8000... minutes is zero. For continuous data you always ask about ranges, using `cdf` and `sf`.

> **Real-world example:** A ride-hailing app like **Careem** or **Uber** could model ride requests in each area of a city as Poisson counts, with a different rate for every 15-minute slot of the week. If the area near a university averages 18 requests between 4:00 and 4:15 pm on weekdays, the `ppf(0.9)` of that distribution says how many drivers to nudge towards it so that 9 slots out of 10 have enough supply. When requests clearly exceed the predicted range (a concert just ended), that is a signal for surge pricing or for sending incentives to nearby drivers.

> **In one line:** The normal describes averages and measurements, the binomial counts successes in n tries, the Poisson counts events at a steady rate, and every model must be checked against the data.

## 10.18 Sampling and the central limit theorem

### Populations and samples

The **population** is everything you want to know about: every order the app will ever take, every user in Pakistan. A **sample** is the part you actually observe. Statistics is the art of learning about the population from a sample, and of saying how sure you are.

A sample only tells you about the population if it is chosen **without bias**. In a **simple random sample**, every member has the same chance of being picked. Real data is rarely like that:

| Bias | What happens | Example |
|---|---|---|
| Selection bias | The way the sample was collected favours some groups | A survey shown only to users of the newest app version |
| Non-response bias | The people who answer differ from those who do not | Ratings come from very happy and very angry customers |
| Survivorship bias | You only see the ones that "survived" a filter | Studying only restaurants still on the app, ignoring those that closed |
| Time bias | The sampled period is unusual | Measuring delivery time only in Ramadan, or only in the rainy season |

> **From the past:** In 1936 the American magazine **The Literary Digest** mailed about ten million mock ballots to predict the presidential election between Franklin Roosevelt and Alf Landon. Around 2.4 million came back, an enormous sample, and they predicted a clear win for Landon. Roosevelt won in a landslide, carrying 46 of the 48 states. The magazine's mailing lists came largely from sources such as car registrations and telephone directories, which in the Great Depression over-represented richer voters, and the people who chose to reply were different again. A young pollster, **George Gallup**, used a much smaller but more carefully chosen sample and called the winner correctly. The magazine closed not long after. The lesson: a biased sample does not get better by getting bigger.

> **Note:** During the Second World War, the statistician **Abraham Wald** worked on where to add armour to bombers. The bullet holes on planes that came back clustered on the wings and body. Wald's insight was that the planes hit in the engines were the ones that did not come back, so the armour belonged where the surviving planes had **no** holes. This is the classic picture of survivorship bias, and it applies directly to app data: your active users are the survivors.

### The sampling distribution and the standard error

Take a sample of 50 orders and compute its mean delivery time. Take another 50 and the mean is slightly different. If you repeated this thousands of times, the sample means would form their own distribution, called the **sampling distribution of the mean**. Its standard deviation is called the **standard error** (SE), and there is a simple formula for it:

```text
                     standard deviation of the data
 standard error  =  ───────────────────────────────
                          √(sample size)
```

Four times as much data halves the standard error. This square root is why precision is expensive: to be twice as precise you need four times the data.

> **Difference:** **Standard deviation vs standard error.** The standard deviation describes the spread of **individual values**: delivery times vary by about 11 minutes from order to order, and more data does not change that. The standard error describes the uncertainty of **an estimate**, such as a mean: the average of 100 orders is uncertain by about 11 / √100 = 1.1 minutes, and it shrinks as the sample grows. Use the standard deviation to describe the data, and the standard error (or a confidence interval) to describe how well you know a number.

### The central limit theorem

The **central limit theorem** (CLT) says: when you average many independent values, the distribution of that average is close to normal, **whatever the shape of the original data**, and its standard deviation is the standard error. This is why the normal distribution appears everywhere in statistics, and why the tests in the next sections work even on skewed data such as delivery times and order values.

You do not have to believe it. Simulate it:

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(1)

# A very skewed "population": exponential, like waiting times
population = rng.exponential(scale=10, size=1_000_000)
print(stats.skew(population))                 # about 2.0: strongly skewed

# 5,000 samples of 50 values each; take the mean of each sample
sample_means = rng.choice(population, size=(5_000, 50)).mean(axis=1)

print(population.mean(), sample_means.mean())  # both about 10.0
print(sample_means.std())                      # about 1.41 ...
print(population.std() / np.sqrt(50))          # ... matches the formula: about 1.41
print(stats.skew(sample_means))                # about 0.3: already close to symmetric
```

Plot a histogram of `population` and of `sample_means` next to each other and you will see a steep slide turned into a bell. With bigger samples, the bell becomes narrower and more symmetric.

> **Try it:** Change the sample size in the simulation from 50 to 5 and to 500. Watch three things: the skewness of the sample means, their standard deviation, and how well it matches `population.std() / np.sqrt(n)`. Then replace the exponential population with your own column, such as `orders["total_pkr"]`.

> **In one line:** A sample tells you about the population only if it is unbiased, and the central limit theorem makes averages roughly normal with a standard error of σ divided by √n.

## 10.19 Confidence intervals

A single number such as "the average delivery time in Lahore is 35.7 minutes" hides how uncertain it is. A **confidence interval** (CI) gives a range of plausible values for the true population number, based on the sample.

### A t-based interval for a mean

For a mean, the 95% confidence interval is roughly the sample mean plus or minus two standard errors. For small samples, the exact multiplier comes from the **t distribution**, which is like the normal but with heavier tails to allow for the extra uncertainty in the estimated standard deviation.

```python
import pandas as pd
from scipy import stats

orders = pd.read_parquet("data/clean/orders.parquet")
lahore = orders.query("city == 'Lahore' and status == 'delivered'")["delivery_min"].dropna()

sample = lahore.sample(200, random_state=5)    # pretend we only have 200 orders
mean = sample.mean()
se = stats.sem(sample)                          # standard error of the mean
low, high = stats.t.interval(0.95, df=len(sample) - 1, loc=mean, scale=se)
print(f"mean {mean:.1f}, 95% CI {low:.1f} to {high:.1f}")   # mean 35.7, 95% CI 34.2 to 37.2
print(lahore.mean())                                          # the "true" value: 37.0
```

Here the true mean (37.0, known because we have all the data) is just inside the interval. That will not always happen. That is what the 95% means.

### What "95% confident" means

The meaning is about the **method**: if you repeated the whole process (draw a sample, compute an interval) many times, about 95% of the intervals would contain the true value. You can check this by simulation:

```python
hits = 0
for i in range(1000):
    s = lahore.sample(50, random_state=i)
    lo, hi = stats.t.interval(0.95, df=49, loc=s.mean(), scale=stats.sem(s))
    hits += lo <= lahore.mean() <= hi
print(hits / 1000)       # about 0.945: close to 95%
```

> **Common mistake:** Saying "there is a 95% probability that the true mean is between 34.2 and 37.2". The true mean is a fixed number; it is either in that range or not. The 95% describes how often intervals made this way catch the truth. In practice, explain it to a non-statistician as "our best estimate is 35.7 minutes, and the data is consistent with anything from about 34 to 37". Also, a CI only covers random sampling error. It does not protect you from a biased sample or a wrong metric.

### The bootstrap: an interval for anything

What about the median, the p90 or a ratio, where there is no simple formula? The **bootstrap** creates many new samples by drawing **with replacement** from your sample, computes the statistic on each, and uses the spread of those results as the uncertainty. It needs no formula, only computing power.

```python
import numpy as np
from scipy import stats

data = sample.to_numpy()
result = stats.bootstrap((data,), np.median, confidence_level=0.95,
                         n_resamples=10_000, rng=np.random.default_rng(0))
print(np.median(data), result.confidence_interval)   # about 35.0, CI about 33.4 to 37.0
```

`stats.bootstrap` takes a tuple of samples (here one), the statistic function, and a random generator so that the result repeats. It uses the BCa method by default, a corrected version that works well for skewed statistics.

> **Tip:** Report every important number with its interval: "smart dispatch saved 2.3 minutes (95% CI 2.0 to 2.5)". The interval tells the reader both the size of the effect and how sure you are, which a p-value alone never does.

> **In one line:** A 95% confidence interval is a range built by a method that catches the true value 95% of the time; use t-intervals for means and the bootstrap for everything else.

## 10.20 Hypothesis testing

### The idea

Karachi's delivered orders average 2.7 minutes slower than Lahore's. Is that a real difference between the cities, or could it be luck in which orders happened to be recorded? A **hypothesis test** answers a precise version of that question.

> **The problem it solved:** At the start of the twentieth century, the **Guinness** brewery in Dublin employed scientists to improve its barley and beer. One of them, **William Sealy Gosset**, had a practical problem: experiments in brewing used very small samples, often just a handful, and the statistical methods of the time assumed large ones. In 1908 he published a solution, the distribution now called **Student's t**, under the pen name "Student", because Guinness did not want competitors to know it was using statistics. In 1925 the British statistician **Ronald Fisher** published "Statistical Methods for Research Workers", which made significance testing and p-values a standard part of science, and suggested 0.05 as a convenient threshold.

The steps of every test are the same:

1. State the **null hypothesis** (H0): the boring explanation, "there is no difference; the true means are equal".
2. State the **alternative hypothesis** (H1): "the true means differ".
3. Choose a **significance level** (α, alpha), usually 0.05, before looking at the result.
4. Compute a **test statistic** from the data, such as the t statistic: the observed difference divided by its standard error.
5. Compute the **p-value**: if H0 were true, the probability of seeing a difference at least as large as the one observed.
6. If the p-value is below α, **reject H0**: the data is hard to explain by chance alone. Otherwise, you **fail to reject** it: the data is consistent with no difference (which is not proof of no difference).

> **Analogy:** A hypothesis test is a trial in court. The null hypothesis is "the defendant is innocent", and it is assumed until the evidence is strong. The p-value measures how surprising the evidence would be if the defendant were innocent. A very small p-value is like evidence that would be very strange for an innocent person, so the jury convicts. A large p-value means "not proven", which is not the same as "proven innocent". The detective from the start of the chapter brings the evidence; the test decides whether it is strong enough.

### Errors and power

| | H0 is really true | H0 is really false |
|---|---|---|
| You reject H0 | **Type I error** (false positive), probability α | Correct: you found a real effect |
| You do not reject H0 | Correct | **Type II error** (false negative), probability β |

**Power** is 1 - β: the probability that the test detects an effect that really exists. Power grows with the size of the effect, with the sample size and with lower noise. A study with low power will usually miss real effects, and when it does "find" something, the estimate tends to be exaggerated.

### The t-test

The two-sample **t-test** compares the means of two groups. Use **Welch's t-test** (`equal_var=False`), which does not assume the two groups have the same spread. It is the safe default.

```python
import pandas as pd
from scipy import stats

orders = pd.read_parquet("data/clean/orders.parquet")
delivered = orders[orders["status"] == "delivered"].dropna(subset=["delivery_min"])
karachi = delivered.loc[delivered["city"] == "Karachi", "delivery_min"]
lahore = delivered.loc[delivered["city"] == "Lahore", "delivery_min"]

result = stats.ttest_ind(karachi, lahore, equal_var=False)
print(karachi.mean() - lahore.mean())        # 2.7 minutes
print(result.statistic, result.pvalue)       # t about 25.6, p about 7e-144
print(result.confidence_interval(0.95))      # CI for the difference in means
```

With about 20,000 orders per city, the difference is overwhelmingly significant. Now see what happens with small samples. This simulation runs the same test 1,000 times on random samples of 40, 100 and 300 orders per city:

```python
for n in (40, 100, 300):
    hits = sum(
        stats.ttest_ind(karachi.sample(n, random_state=i),
                        lahore.sample(n, random_state=10_000 + i),
                        equal_var=False).pvalue < 0.05
        for i in range(1000)
    )
    print(n, hits / 1000)
# 40 0.177
# 100 0.388
# 300 0.85
```

The difference is real in every run, yet with 40 orders per city the test finds it less than one time in five. That is low power. A "not significant" result from a small sample often means "we did not collect enough data", not "there is no difference".

Other common tests, all in `scipy.stats`:

| Test | Question | Function |
|---|---|---|
| One-sample t-test | Is the mean different from a fixed value (for example a 35-minute promise)? | `ttest_1samp(x, popmean=35)` |
| Paired t-test | Did the same items change (same riders before and after training)? | `ttest_rel(before, after)` |
| Mann-Whitney U | Do two groups differ, without assuming normality (ranks, not means)? | `mannwhitneyu(a, b)` |
| Chi-square test of independence | Are two categorical variables related? | `chi2_contingency(table)` |
| Proportions z-test | Do two conversion rates differ? | `statsmodels` `proportions_ztest` |

### The chi-square test for categories

The **chi-square test of independence** checks whether two categorical variables are related, using a table of counts. It compares the observed counts with the counts you would expect if there were no relationship.

```python
# Is cancellation related to payment method?
table = pd.crosstab(orders["payment_method"], orders["status"])
chi2, p, dof, expected = stats.chi2_contingency(table)
print(table)
print(chi2, p, dof)          # chi2 about 1.4, p about 0.49, dof 2: no evidence of a link

# Is being late related to the city (delivered orders only)?
table = pd.crosstab(delivered["city"], delivered["is_late"])
print(stats.chi2_contingency(table)[:3])   # chi2 about 338, p about 3e-74: strongly related
```

The first test says the data is fully consistent with cancellation rates being the same for cash, card and wallet. The second says the late rate clearly differs between cities.

> **Real-world example:** For **ScamShield AI**, you might ask whether messages in Urdu are reported as scams more often than messages in English. Build a 2 by 2 table of counts (language by scam or not) from the labelled data and run `chi2_contingency`. If 620 of 2,000 Urdu messages and 180 of 2,000 English messages are scams, the test gives a p-value far below 0.001. The useful next step is not the p-value but the size: 31% versus 9%. That tells you the Urdu model deserves more training data and its own evaluation set.

### How p-values are misread

The p-value is the most misunderstood number in science. It is **not** any of these:

1. **Not the probability that H0 is true.** A p-value of 0.03 does not mean "3% chance there is no effect". It is the probability of data this extreme **if** there were no effect.
2. **Not the size or importance of the effect.** With 20,000 orders per group, a difference of 0.2 minutes can have p below 0.001 and still not matter to anyone.
3. **Not proof of no effect when large.** p = 0.4 with 40 orders per group means "this experiment could not tell", as the power simulation showed.
4. **Not a reason to stop at 0.049 and ignore 0.051.** The 0.05 line is a convention. Treat evidence as a scale, and report effect sizes and intervals.
5. **Not valid after many tries.** If you run 20 tests on pure noise at α = 0.05, you should expect about one "significant" result. When you test many things, correct for it (the Bonferroni correction divides α by the number of tests, and `statsmodels.stats.multitest.multipletests` offers better methods) or treat the results as exploratory.

> **Difference:** **Statistical significance vs practical significance.** A result is **statistically significant** when it is unlikely to be pure chance; that depends heavily on sample size. It is **practically significant** when the effect is big enough to matter for the decision: a saving of 2 minutes on a 38-minute delivery matters, a saving of 6 seconds probably does not. Big data makes tiny effects significant, and small data hides big ones. Always report the effect size with a confidence interval, and compare it with the threshold you wrote down in step 1 of the workflow.

> **Looking ahead:** Science and industry are moving away from treating p below 0.05 as a pass mark. In 2016 the American Statistical Association published a formal statement warning against exactly the misreadings above. Expect more reports built on effect sizes and confidence intervals, more pre-registered analyses (the plan is written down before the data arrives), and more **Bayesian** methods, which answer the question people actually want ("what is the probability that B is better than A?"). Learn the classical tests well first, because every newer method is explained in contrast to them.

> **In one line:** A hypothesis test asks how surprising the data would be if nothing were going on; the p-value is that surprise, not the size of the effect and not the probability that the null is true.

## 10.21 A/B testing end to end

An **A/B test** (also called an online controlled experiment) shows two versions of something to randomly chosen users or orders at the same time, and measures which one performs better. Version A is the **control** (what exists today) and version B is the **treatment** (the change). Because the only systematic difference between the groups is the change, a difference in the results can be credited to the change. This is the most reliable way to answer "did our feature work?".

> **The problem it solved:** Without an experiment, teams compare "before" and "after" a launch. But many things change at the same time: the season, a marketing campaign, a competitor's outage, a public holiday. A before-and-after difference mixes all of them with the effect of the feature. Ronald Fisher's work on agricultural field trials in the 1920s and his 1935 book "The Design of Experiments" established the key idea: assign treatments **at random**, so that every other cause is spread evenly across the groups. Web companies applied the same idea to software in the 2000s, because they could randomise millions of users cheaply and measure results in days.

### Step 1: choose the metric

Every experiment needs one **primary metric**, decided before it starts, plus **guardrail metrics** that must not get worse.

| Kind | What it is | Smart dispatch example | Checkout button example |
|---|---|---|---|
| Primary metric | The one number the decision depends on | Average delivery minutes | Conversion rate (orders / checkout visits) |
| Guardrail metrics | Must not get significantly worse | Cancellation rate, rating, rider idle time | Refund rate, page load time, payment errors |
| Diagnostic metrics | Help explain why | Distance per assignment, wait at restaurant | Clicks on the button, time on page |

Also choose the **randomisation unit**: what gets assigned to A or B. It can be a user, a session, an order, a restaurant or a whole city for a time slot. Users are the usual choice for app features, because a user who sees both versions is confused and contaminates both groups.

### Step 2: calculate the sample size

Before starting, decide the smallest effect worth detecting, called the **minimum detectable effect** (MDE). Then calculate how much data you need to detect it with enough power. For a conversion rate, the standard formula per group is:

```text
          (z_α/2 + z_β)² × [ p1(1 - p1) + p2(1 - p2) ]
   n  =  ────────────────────────────────────────────
                         (p2 - p1)²

   p1 = baseline rate, p2 = baseline + MDE
   z_α/2 = 1.96 for α = 0.05 (two-sided), z_β = 0.84 for 80% power
```

```python
import numpy as np
from scipy import stats
from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize


def n_per_group(p1: float, p2: float, alpha: float = 0.05, power: float = 0.80) -> int:
    """Sample size per group to detect a change from p1 to p2 (two-sided test)."""
    z_a = stats.norm.ppf(1 - alpha / 2)
    z_b = stats.norm.ppf(power)
    var = p1 * (1 - p1) + p2 * (1 - p2)
    return int(np.ceil((z_a + z_b) ** 2 * var / (p2 - p1) ** 2))


print(n_per_group(0.12, 0.13))        # 17166 visits per group to detect 12% -> 13%

# statsmodels gives the same answer (~17163) and handles other designs too
effect = proportion_effectsize(0.13, 0.12)
print(NormalIndPower().solve_power(effect_size=effect, alpha=0.05, power=0.8))
```

Detecting a lift from 12% to 13% needs about 17,000 visits per group, 34,000 in total. Detecting 12% to 12.5% needs about four times as many, because the required sample grows with one over the effect squared. If the app gets 5,000 checkout visits a day, the first test needs about a week. Always run for **whole weeks**, so that each weekday is represented equally.

### Step 3: run it properly

- **Randomise with a stable hash.** Assign each user by hashing their id with the experiment name, so the same user always gets the same version and different experiments are independent.
- **Log the assignment** at the moment the user is exposed, together with the version, and join outcomes to it later.
- **Run an A/A test** once in a while: two identical versions. It should show no difference about 95% of the time. If it often does, your pipeline is broken.
- **Do not change the experiment while it runs.** Changing the split or the feature halfway mixes two experiments into one.

```typescript
// NestJS service: deterministic assignment of a user to a variant.
import { createHash } from 'node:crypto';

export function assignVariant(
  userId: string,
  experiment: string,
  treatmentShare = 0.5,
): 'control' | 'treatment' {
  // Same user + same experiment -> always the same bucket.
  // Different experiments hash differently, so they are independent.
  const hash = createHash('sha256').update(`${experiment}:${userId}`).digest();
  const bucket = hash.readUInt32BE(0) / 0xffffffff;      // a number from 0 to 1
  return bucket < treatmentShare ? 'treatment' : 'control';
}
```

### Step 4: analyse

First, check the **sample ratio**. If you planned a 50/50 split, the group sizes should be close to equal. A big imbalance, called a **sample ratio mismatch** (SRM), means something is broken: a bug drops some users from one group, or bots land mostly in one version. A chi-square test checks it. Many teams treat a p-value below 0.001 as a red flag and do not trust the results until the cause is found.

```python
from scipy import stats

print(stats.chisquare([17200, 17180]).pvalue)   # 0.91: fine
print(stats.chisquare([17200, 16650]).pvalue)   # 0.003: suspicious; find out why
```

Then compare the primary metric, with a test **and** a confidence interval for the difference:

```python
import numpy as np
from statsmodels.stats.proportion import confint_proportions_2indep, proportions_ztest

conversions = np.array([2064, 2240])      # control, treatment
visits = np.array([17200, 17180])
print(conversions / visits)                # 12.00% vs 13.04%

z, p = proportions_ztest(conversions, visits)
low, high = confint_proportions_2indep(conversions[1], visits[1],
                                       conversions[0], visits[0], compare="diff")
print(f"p = {p:.4f}, lift = {low:+.2%} to {high:+.2%}")
# p = 0.0036, lift = +0.34% to +1.74%   (percentage points)
```

The treatment raised conversion by about 1.0 percentage point, and the data is consistent with anything from +0.3 to +1.7 points. The decision then compares that with the threshold written down before the test, and checks every guardrail the same way.

### Step 5: the pitfalls

**Peeking.** The most common mistake in A/B testing is checking the p-value every day and stopping as soon as it drops below 0.05. Each look is another chance for noise to cross the line. This simulation runs 1,000 A/A tests (no real difference) for 20 days, and checks every day:

```python
import numpy as np
from statsmodels.stats.proportion import proportions_ztest

rng = np.random.default_rng(7)
runs, days, per_day, rate = 1000, 20, 500, 0.12
stopped_early = significant_at_end = 0

for _ in range(runs):
    a = rng.binomial(1, rate, (days, per_day)).sum(axis=1).cumsum()   # running totals
    b = rng.binomial(1, rate, (days, per_day)).sum(axis=1).cumsum()
    n = per_day * np.arange(1, days + 1)
    pvalues = [proportions_ztest([a[d], b[d]], [n[d], n[d]])[1] for d in range(days)]
    stopped_early += min(pvalues) < 0.05      # "significant" on at least one day
    significant_at_end += pvalues[-1] < 0.05  # checked once, at the planned end

print(stopped_early / runs, significant_at_end / runs)    # about 0.24 vs 0.04
```

Checking once at the planned end gives the promised 5% false positive rate (4% here, by chance). Checking daily and stopping at the first "win" gives about 24%: one in four "winning" features did nothing. Either fix the duration in advance, or use a method designed for continuous monitoring (**sequential testing**), which many experimentation platforms provide.

Other pitfalls:

- **Novelty and learning effects.** Users click a new button because it is new. Run long enough for the effect to settle, and look at the effect over time.
- **Many metrics, many segments.** With 20 metrics, one will move by chance. Decide the primary metric in advance and treat segment results ("it worked for Android users in Multan") as ideas for a new test.
- **Interference between groups.** In a marketplace, groups share the same riders, drivers or stock. If smart dispatch orders get the best riders, control orders get worse ones, and the measured gain is bigger than the real gain at full rollout. The fix is to randomise bigger units, such as a **switchback** design that switches a whole city between versions every hour or two.
- **Wrong unit of analysis.** If you randomise users but analyse orders, heavy users count many times and the standard errors are too small. Analyse at the level you randomised, or use methods that account for it.

> **From the past:** In December 2007, **Dan Siroker** joined Barack Obama's presidential campaign as its director of analytics. The campaign's sign-up page had a photo or video and a button, and most visitors left without giving their email address. Siroker's team tested several images and videos against several button labels, such as "Sign Up", "Learn More" and "Join Us Now", with visitors split at random. The staff's favourite, a video, did worse than the images. The best combination, a family photo with a "Learn More" button, raised the sign-up rate by about 40%, which Siroker later estimated brought in millions of extra email addresses and tens of millions of dollars in donations. The lesson: experienced people's opinions about what works are often wrong, and a cheap experiment beats a long meeting.

> **Real-world example:** An online store like **Daraz** wants to test a "Buy now, pay on delivery" badge on product pages. The randomisation unit is the user, assigned with a hash of the user id. The primary metric is the share of product page visitors who place an order within a day; the guardrails are the return rate and the share of cash-on-delivery orders that are refused at the door. Using the formula with a 3% baseline and a 0.3-point MDE gives about 53,000 users per group, so with its traffic the test runs for two full weeks. The team checks the sample ratio on day one, does not look at the main result until day 14, and reports the lift with its confidence interval and both guardrails.

> **Looking ahead:** Expect experimentation to become a standard part of every product stack, the way error tracking already is. Tools such as GrowthBook, Statsig and Eppo, and the experiment features of analytics platforms, already offer sequential testing that is safe to peek at, and **variance reduction** methods such as CUPED, which use each user's behaviour before the test to remove noise and reach a result with less traffic. For marketplaces, switchback and cluster designs are spreading. Learn the basics in this section, and you will understand what those tools are doing.

> **In one line:** An A/B test randomises users between versions; fix the metric, sample size and duration in advance, check the sample ratio, report the lift with a confidence interval, and never stop early because of a good-looking p-value.

## 10.22 Correlation versus causation

### Correlation

**Correlation** measures how strongly two numeric variables move together, from -1 (perfectly opposite) through 0 (no straight-line relationship) to +1 (perfectly together).

```python
import pandas as pd
from scipy import stats

orders = pd.read_parquet("data/clean/orders.parquet")
rated = orders.dropna(subset=["delivery_min", "rating"])

print(stats.pearsonr(rated["distance_km"], rated["delivery_min"]))   # r about +0.64
print(stats.pearsonr(rated["delivery_min"], rated["rating"]))        # r about -0.59
print(stats.spearmanr(rated["delivery_min"], rated["rating"]))       # rho about -0.57
```

> **Difference:** **Pearson vs Spearman correlation.** **Pearson's r** measures how well the points fit a straight line, using the actual values, so one extreme point can change it a lot. **Spearman's rho** first replaces each value by its rank (1st, 2nd, 3rd ...) and then computes Pearson on the ranks, so it measures any relationship that always goes in one direction (monotonic), even if it is curved, and it resists outliers. Ratings from 1 to 5 are ordered categories rather than true numbers, so Spearman is the more honest choice for them.

A correlation of 0 does not mean "no relationship". A U-shaped relationship (very fast and very slow riders both get complaints) can have r = 0. Chapter 3 showed **Anscombe's quartet**: four datasets with the same correlation and completely different shapes. Always plot the scatter before trusting the number.

### Why correlation is not causation

Customers who rate orders 5 stars order again more often. Does a 5-star experience cause loyalty? Maybe. But loyal customers may also be in areas close to many restaurants, which gives them fast deliveries and high ratings. Three explanations other than causation are always possible:

1. **A confounder**: a third variable causes both. Distance affects both delivery time and rating.
2. **Reverse causation**: the effect causes the "cause". Restaurants with many orders may get faster because they hired more staff, not the other way round.
3. **Chance**: with enough variables, some pairs correlate by luck, especially in small samples.

The only clean way to prove that X causes Y is to change X at random and watch Y, which is exactly an A/B test. When an experiment is impossible (you cannot randomly make deliveries late on purpose), analysts use methods that try to compare like with like: stratifying by the confounder, regression with control variables, **difference-in-differences** (compare the change in a city that got a feature with the change in a similar city that did not), and natural experiments (a sudden road closure that changed distances for some customers only).

### Simpson's paradox

**Simpson's paradox** happens when a trend that appears in every group reverses when the groups are combined. It is caused by a confounder that is unevenly spread between groups.

```python
import pandas as pd

# Pass rates for online vs in-person classes, in an easy and a hard course
results = pd.DataFrame({
    "mode":     ["online", "online", "in_person", "in_person"],
    "course":   ["easy", "hard", "easy", "hard"],
    "students": [50, 250, 300, 50],
    "passed":   [45, 105, 255, 15],
})
results["pass_rate"] = results["passed"] / results["students"]
print(results)                     # online wins in BOTH courses: 90% vs 85%, 42% vs 30%

overall = results.groupby("mode")[["passed", "students"]].sum()
print(overall["passed"] / overall["students"])
# in_person    0.771
# online       0.500             # ... but loses overall: 50% vs 77%
```

Online students did better in both courses. Overall they look much worse, because most online students took the hard course. The confounder is the course difficulty. The fair comparison is within each course.

> **From the past:** In 1973 the **University of California, Berkeley** looked at its graduate admissions for the autumn term and found that about 44% of male applicants were admitted, against about 35% of female applicants. It looked like clear evidence of bias against women. In 1975 the statistician **Peter Bickel** and colleagues published an analysis in the journal Science that looked department by department. In most departments, women were admitted at a similar or even slightly higher rate than men. The overall gap appeared because women applied more often to the most competitive departments, which rejected most applicants of either sex. The case became the textbook example of Simpson's paradox: before you conclude anything from a total, check whether the groups inside it tell a different story.

> **Real-world example:** A **school or university LMS** reports that students who watch the recorded lectures score lower than students who do not. A dean might conclude that recordings hurt learning. A better analysis asks who watches recordings: students who missed class because of work or illness, and students who were already struggling. Comparing students with similar attendance and earlier grades, or running an experiment where some sections get recordings a week earlier, separates the effect of the recordings from the type of student who uses them.

> **Common mistake:** Reading a dashboard correlation as a recommendation. "Users who enable notifications spend 3 times more, so let's force everyone to enable notifications." Users who choose notifications were already the most engaged. Forcing the rest will annoy them and may increase uninstalls. Ask "what else differs between these groups?", and test the change with an experiment before rolling it out.

> **In one line:** Correlation measures how two variables move together; only a randomised experiment, or a careful like-with-like comparison, can show that one causes the other.

## 10.23 Time series basics

A **time series** is a sequence of measurements in time order: orders per hour, revenue per day, average delivery time per week. Time series have structure that ordinary data does not, and they need their own tools.

### A datetime index, resampling and rolling windows

With a datetime index, pandas can **resample**: group rows into regular time buckets.

```python
import pandas as pd

orders = pd.read_parquet("data/clean/orders.parquet")
ts = orders.set_index("created_at").sort_index()

daily = ts.resample("D").size()                    # orders per calendar day
weekly_revenue = ts.resample("W-SUN")["total_pkr"].sum()   # weeks ending on Sunday
hourly = ts.resample("h").size()                   # orders per hour (lower-case "h")
daily_minutes = ts["delivery_min"].resample("D").mean()

# Average orders for each hour of the day: the daily shape
profile = hourly.groupby(hourly.index.hour).mean()
# peaks: about 62 at 13:00 and about 75 at 20:00; close to 0 from 2 to 6 am

# Rolling windows smooth the noise
smooth = daily.rolling(7).mean()                   # 7-day moving average
smooth_c = daily.rolling(7, center=True).mean()    # centred: better for charts, not forecasts

# Change over time
daily.diff(7)          # difference from the same weekday last week
daily.pct_change()     # percentage change from the day before
daily.shift(1)         # yesterday's value on today's row (a "lag")
```

> **Difference:** **`resample` vs `rolling`.** `resample("W")` cuts time into fixed, non-overlapping buckets and returns one value per bucket: 13 weeks give 13 rows. `rolling(7)` slides a window along the series and returns one value per original row: each day gets the average of itself and the 6 days before. Use `resample` to change the frequency of the data, and `rolling` to smooth it or to build features such as "orders in the last 7 days".

### Trend and seasonality

Most business series combine three parts:

- **Trend**: the long-term direction (orders slowly growing).
- **Seasonality**: patterns that repeat at a fixed period (busy weekends every 7 days, the dinner peak every 24 hours, Ramadan and Eid every year).
- **Residual**: what is left, the noise and the surprises.

```python
from statsmodels.tsa.seasonal import seasonal_decompose

parts = seasonal_decompose(daily, model="additive", period=7)
print(parts.seasonal.head(7).round(1))     # the repeating weekly pattern, in orders
parts.plot()                               # four panels: data, trend, seasonal, residual
# Weekdays average about 600-620 orders; Saturday and Sunday about 790-800
```

**Additive** seasonality means "Saturday adds about 125 orders to the weekly average"; that is what `parts.seasonal` holds. **Multiplicative** seasonality (`model="multiplicative"`) means "Saturday is 30% busier", which fits better when the series grows and the swings grow with it.

### Simple forecasting

Before any fancy model, try the simple baselines. They are often hard to beat, and a complex model that cannot beat them is useless.

- **Naive**: tomorrow equals today.
- **Seasonal naive**: next Saturday equals last Saturday.
- **Moving average**: the mean of the last k days.
- **Exponential smoothing**: a weighted average in which recent days count more. The **Holt-Winters** version adds a trend and a seasonal pattern.

The most important rule: **evaluate on the future**. Split by time, never randomly. Train on everything before a cut-off date, forecast the days after it, and measure the error.

```python
import pandas as pd
from statsmodels.tsa.holtwinters import ExponentialSmoothing

train, test = daily[:-14], daily[-14:]         # last 14 days held out

forecasts = {
    "naive": pd.Series(train.iloc[-1], index=test.index),
    "seasonal naive": pd.Series(train.iloc[-7:].to_numpy().tolist() * 2, index=test.index),
    "7-day mean": pd.Series(train.iloc[-7:].mean(), index=test.index),
    "holt-winters": ExponentialSmoothing(train, seasonal="add", seasonal_periods=7)
                    .fit().forecast(14),
}
for name, forecast in forecasts.items():
    mae = (test - forecast).abs().mean()        # mean absolute error, in orders per day
    print(f"{name:15} {mae:6.1f}")
# naive             83.1
# seasonal naive    34.3
# 7-day mean        71.8
# holt-winters      19.4
```

The naive and moving-average forecasts ignore the weekend pattern and miss by 70 to 80 orders a day. Seasonal naive halves that. Holt-Winters, which learns the weekly pattern and smooths out noise, is best at about 19 orders a day, around 3% of a typical day. That is good enough to plan rider shifts.

> **Common mistake:** Splitting time series data at random for training and testing. If the test set contains Tuesday and the training set contains the Monday and Wednesday around it, the model "predicts" Tuesday by looking at its neighbours, and the error looks far better than it will be on the real future. The same leak happens with features: a 7-day rolling average must only use past days, so do not use `center=True` for features. Always split by time, and for more confidence repeat the test at several cut-off dates (a **rolling-origin** backtest).

Chapter 11 covers stronger forecasting models: ARIMA, Prophet, gradient boosting with lag features, and neural models. They all start from the ideas here: a datetime index, seasonality, baselines and time-based evaluation.

> **Real-world example:** A food delivery app like **foodpanda** must decide on Thursday how many riders to schedule for each hour of next week, city by city. A Holt-Winters or seasonal model per city and hour gives the expected orders, and the Poisson distribution from section 10.17 turns "expected 310 orders at 8 pm" into "schedule enough riders for 345, so that we cope in 95% of weeks". Known events, such as an Eid holiday, a cricket final or forecast heavy rain, are added as adjustments, because the model has never seen them on those dates before.

> **Looking ahead:** Expect **time-series foundation models** to become a common first try. Google's TimesFM and Amazon's Chronos are models pre-trained on huge collections of time series that can forecast a new series with no training, much as an LLM answers a question it was never trained on. They are already available as open models. They will not replace the discipline in this section: you will still need a clean datetime index, a seasonal naive baseline and a time-based backtest to know whether the new model is actually better for your data.

> **In one line:** Resample to change frequency, roll to smooth, separate trend from seasonality, beat the seasonal naive baseline, and always test forecasts on the future.

## 10.24 Dashboards with Streamlit

A notebook is for the analyst. A **dashboard** is for everyone else: the operations manager who checks late deliveries every morning, the restaurant team who wants their own numbers. Building a web dashboard with Next.js and a charting library takes days. **Streamlit** turns a Python script into an interactive web app in an hour.

> **The problem it solved:** Data scientists could produce analyses in Python, but sharing them as an app meant asking a web developer to rebuild everything in JavaScript, or learning Flask, HTML and a charting library themselves. In 2018 **Adrien Treuille**, **Thiago Teixeira** and **Amanda Kelly** founded Streamlit, and in 2019 they released it as open source. The idea was radical in its simplicity: write a normal top-to-bottom Python script, and each widget call (`st.slider`, `st.selectbox`) both draws a control and returns its current value. In 2022 Snowflake bought the company, and Streamlit remains open source.

### How Streamlit runs your script

Streamlit's model is unusual, and understanding it prevents most bugs:

1. A user opens the page. Streamlit runs your script **from top to bottom**, and every `st.` call adds an element to the page.
2. The user changes a widget, for example picks a city. Streamlit runs the **whole script again**, top to bottom, and the widget call now returns the new value.
3. To avoid reloading data on every rerun, you mark slow functions with `@st.cache_data`. Streamlit stores the result and returns it instantly next time, as long as the arguments are the same.

### The orders dashboard

```python
# app.py: run with  uv run streamlit run app.py
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title="Orders dashboard", layout="wide")


@st.cache_data  # read the file once, not on every click
def load_orders() -> pd.DataFrame:
    return pd.read_parquet("data/clean/orders.parquet")


orders = load_orders()

# Sidebar filters: each widget returns its current value
st.sidebar.header("Filters")
all_cities = sorted(orders["city"].dropna().unique())
cities = st.sidebar.multiselect("City", options=all_cities, default=all_cities)
dates = st.sidebar.date_input(
    "Dates", value=(orders["created_at"].min().date(), orders["created_at"].max().date()))
late_limit = st.sidebar.slider("Late after (minutes)", 30, 60, 45)
if len(dates) != 2:            # the user has picked only the start date so far
    st.stop()
start, end = dates

day = orders["created_at"].dt.date
view = orders[orders["city"].isin(cities) & (day >= start) & (day <= end)]
delivered = view[view["status"] == "delivered"]

# Headline numbers
st.title("Food delivery orders")
c1, c2, c3, c4 = st.columns(4)
c1.metric("Orders", f"{len(view):,}")
c2.metric("Revenue (PKR)", f"{view['total_pkr'].sum():,.0f}")
c3.metric("Median delivery", f"{delivered['delivery_min'].median():.1f} min")
c4.metric("Late rate", f"{(delivered['delivery_min'] > late_limit).mean():.1%}")

# Charts
daily = view.set_index("created_at").resample("D").size().rename("orders").reset_index()
st.plotly_chart(px.line(daily, x="created_at", y="orders", title="Orders per day"))

left, right = st.columns(2)
by_hour = (delivered.groupby(["hour", "city"], observed=True)["delivery_min"]
           .mean().reset_index())
left.plotly_chart(px.line(by_hour, x="hour", y="delivery_min", color="city",
                          title="Average delivery time by hour"))
right.plotly_chart(px.histogram(delivered, x="delivery_min", nbins=50,
                                title="Delivery time distribution"))
with st.expander("Raw data"):
    st.dataframe(view.head(500))
```

```bash
uv run streamlit run app.py      # opens http://localhost:8501; saves reload the page
```

The `if len(dates) != 2: st.stop()` line handles a real detail: while the user is choosing a range, the date widget briefly returns only one date. `st.stop()` ends this run quietly instead of crashing.

To share the dashboard, deploy it like any Python web app (Volume 1, Chapter 35): a Docker image that runs `streamlit run app.py --server.port 8501 --server.address 0.0.0.0` behind Nginx with HTTPS, or Streamlit's own Community Cloud for public data. Put it behind a login: Streamlit's `st.login()` signs users in through an OpenID Connect provider such as Google or Microsoft (configured in `.streamlit/secrets.toml`), or you can use an authenticating reverse proxy. Never connect it to the production database with a write-capable user.

> **Difference:** **Streamlit vs a BI tool vs a custom web app.** Streamlit is Python code: perfect when the dashboard needs your own cleaning functions, statistics or a model, and when the audience is small. A BI tool such as Metabase, Apache Superset, Power BI or Looker Studio is configured with clicks and SQL, has users, permissions, schedules and email reports built in, and suits standard business metrics for many viewers. A custom Next.js dashboard (Volume 1, Chapter 17) is the right choice when the dashboard is part of your product, for example the sales page every restaurant owner sees in their partner app.

> **Real-world example:** **BloodBridge** could give its volunteer coordinators a Streamlit dashboard over a nightly Parquet export: open blood requests by city and blood group, the median time from request to first donor response, and the share of requests that never got a response within 24 hours. A slider for the search radius (5, 10 or 15 km) re-runs a simple analysis of how many eligible donors (outside the 90-day cooldown) each open request would reach. Because donor data is personal health information, the export holds only ids and areas, not names or phone numbers, and the app sits behind the coordinators' login.

> **Looking ahead:** Expect more dashboards to be generated from a plain-English request, with an LLM writing the Streamlit or SQL code, and more "chat with your data" features inside BI tools. Both make wrong numbers easier to produce as well as charts. The analyst who can check that a generated query filters cancelled orders, handles time zones and does not average averages will be the one people trust.

> **In one line:** Streamlit reruns your Python script on every interaction, so cache data loading, keep the script simple, and protect the app with a login.

## 10.25 Telling a story with data

An analysis only creates value when someone acts on it. Most decision makers will read one page or watch five minutes of a meeting. Your job is to make the conclusion impossible to miss and easy to check.

**Lead with the answer.** Start with the recommendation and the main number, then the evidence, then the details. This is the **pyramid principle**, used in consulting and journalism. "Roll out smart dispatch to all cities: it cut delivery time by 2.3 minutes with no rise in cancellations" is a first line. "We analysed 60,000 orders" is not.

**One message per chart.** The chart title is that message, written as a sentence. Highlight the important line in a strong colour and grey out the rest. Annotate the moment that matters ("smart dispatch starts") directly on the chart.

**Show uncertainty honestly.** Give ranges, not just points: "2.0 to 2.5 minutes". Say what the data cannot tell you ("we only tested in March; Ramadan traffic may differ").

**Use the audience's words and units.** "Riders", "late orders", "rupees", not `delivery_min`, `is_late` or `subtotal_pkr`.

**Make it reproducible.** Every number in the memo should come from a script someone else can run, with the date of the data export.

> **Analogy:** This is the detective's closing speech to the jury. She does not read out every note from her notebook in the order she wrote them. She states who did it, shows the three strongest pieces of evidence, admits what is still uncertain, and explains why the other suspects are ruled out. The notebook stays available for anyone who wants to check.

> **Common mistake:** Showing the analysis in the order you did it: first how you cleaned the data, then twenty exploratory charts, and the conclusion on the last slide, after the manager has left for another meeting. Reverse it. Put the conclusion and recommendation first, the two or three charts that support it next, and move the method and the rest of the charts into an appendix.

> **In one line:** Lead with the decision and the number, give each chart one message, show the uncertainty, and keep the method in an appendix.

## 10.26 Putting it all together: an end-to-end analysis of food delivery orders

Now we do a complete analysis, exactly as you would at work. The operations lead of a food delivery app sends a message: "Customers keep complaining about late orders, especially in Karachi at dinner. Also, the product team wants to roll out smart dispatch everywhere. Can you tell us what is going on and whether we should?"

### Step 1: the questions, written down first

| Question | Decision | Metric | Threshold |
|---|---|---|---|
| Q1. Where and when are orders late? | Where to add rider incentives | Late rate (delivered orders over 45 minutes) | Focus on cells clearly above the rest |
| Q2. Is Karachi's lateness explained by longer distances? | Incentives vs restaurant or routing fixes | Late rate within distance bands | Gap remains within bands |
| Q3. Should smart dispatch roll out? | Roll out or not | Mean delivery minutes; guardrail: cancellation rate | Saves at least 1 minute; cancellations not significantly worse |
| Q4. How many orders next fortnight? | Rider schedules | Daily orders | Beats the seasonal naive baseline |

### Step 2: the analysis script

The script reads the clean Parquet file from section 10.7, checks its assumptions, and answers the four questions in order. Every number in the memo comes from its output.

```python
# src/analysis.py: run with  uv run python src/analysis.py
import pandas as pd
from scipy import stats
from statsmodels.stats.proportion import confint_proportions_2indep, proportions_ztest
from statsmodels.tsa.holtwinters import ExponentialSmoothing

orders = pd.read_parquet("data/clean/orders.parquet")

# 0. Sanity checks: fail loudly if the data is not what we think it is.
assert orders.index.is_unique, "duplicate order ids"
assert orders["subtotal_pkr"].gt(0).all(), "non-positive subtotal"
assert orders["created_at"].between("2026-01-01", "2026-04-01").all(), "date out of range"
print(f"{len(orders):,} orders, {orders['city'].isna().mean():.2%} without a city")

delivered = orders[orders["status"] == "delivered"].dropna(subset=["delivery_min"])

# Q1. Late rate (%) by city and time slot.
slot = pd.cut(delivered["hour"], bins=[-1, 10, 16, 18, 21, 23],
              labels=["night/morning", "lunch", "afternoon", "dinner", "late night"])
late = delivered.assign(slot=slot).pivot_table(
    index="city", columns="slot", values="is_late", aggfunc="mean", observed=True)
print((late * 100).round(1))
chi2, p, dof, _ = stats.chi2_contingency(pd.crosstab(delivered["city"], delivered["is_late"]))
print(f"city vs late: chi2={chi2:.0f}, dof={dof}, p={p:.1e}")

# Q2. Compare like with like: late rate within distance bands.
band = pd.cut(delivered["distance_km"], [0, 2, 5, 10, 15],
              labels=["0-2 km", "2-5 km", "5-10 km", "10-15 km"])
print(delivered.assign(band=band).pivot_table(
    index="band", columns="city", values="is_late", aggfunc="mean", observed=True).round(3))

# Q3. The smart dispatch experiment (March).
exp = orders[orders["variant"].isin(["control", "smart_dispatch"])].copy()
exp["variant"] = exp["variant"].cat.remove_unused_categories()
counts = exp["variant"].value_counts().sort_index()          # control, smart_dispatch
print("sample ratio check p =", round(stats.chisquare(counts).pvalue, 3))

print(exp.groupby("variant", observed=True).agg(
    orders=("status", "size"),
    mean_min=("delivery_min", "mean"),                       # NaN for cancelled: skipped
    late_rate=("delivery_min", lambda s: s.dropna().gt(45).mean()),
    cancel_rate=("status", lambda s: s.eq("cancelled").mean()),
    avg_rating=("rating", "mean"),
).round(3))

ctrl = exp.loc[exp["variant"] == "control", "delivery_min"].dropna()
test = exp.loc[exp["variant"] == "smart_dispatch", "delivery_min"].dropna()
res = stats.ttest_ind(test, ctrl, equal_var=False)
ci = res.confidence_interval(0.95)
print(f"delivery time: {test.mean() - ctrl.mean():+.2f} min "
      f"(95% CI {ci.low:.2f} to {ci.high:.2f}), p={res.pvalue:.1e}")

cancelled = exp.groupby("variant", observed=True)["status"].apply(lambda s: s.eq("cancelled").sum())
_, p_cancel = proportions_ztest(cancelled.to_numpy(), counts.to_numpy())
lo, hi = confint_proportions_2indep(cancelled["smart_dispatch"], counts["smart_dispatch"],
                                    cancelled["control"], counts["control"])
print(f"cancel rate change: {lo:+.2%} to {hi:+.2%}, p={p_cancel:.2f}")

# Q4. Forecast daily orders: backtest on the last 14 days, then forecast forward.
daily = orders.set_index("created_at").resample("D").size()
train, holdout = daily[:-14], daily[-14:]
hw = ExponentialSmoothing(train, seasonal="add", seasonal_periods=7).fit().forecast(14)
snaive = pd.Series(train.iloc[-7:].to_numpy().tolist() * 2, index=holdout.index)
print(f"backtest MAE: Holt-Winters {(holdout - hw).abs().mean():.0f}, "
      f"seasonal naive {(holdout - snaive).abs().mean():.0f} orders/day")
model = ExponentialSmoothing(daily, seasonal="add", seasonal_periods=7).fit()
print(model.forecast(14).round().astype(int).to_string())
```

### Step 3: reading the output

The run prints, in short:

```text
60,000 orders, 0.51% without a city

slot       night/morning  lunch  afternoon  dinner  late night
city
Islamabad           14.2   14.2       14.3    32.9        14.0
Karachi             17.5   20.3       20.3    45.3        20.0
Lahore              14.3   15.3       14.6    35.8        14.7
city vs late: chi2=338, dof=2, p=3.3e-74

city      Islamabad  Karachi  Lahore
band
0-2 km        0.059    0.080   0.060
2-5 km        0.159    0.261   0.184
5-10 km       0.564    0.708   0.566
10-15 km      0.984    0.992   0.994

sample ratio check p = 0.848
                orders  mean_min  late_rate  cancel_rate  avg_rating
control          11394    38.121      0.236        0.045       3.282
smart_dispatch   11423    35.865      0.188        0.042       3.411
delivery time: -2.26 min (95% CI -2.55 to -1.96), p=2.6e-51
cancel rate change: -0.86% to +0.20%, p=0.23

backtest MAE: Holt-Winters 19, seasonal naive 34 orders/day
2026-04-01 ... 707, 694, 710, 880, 889, 705, 706, ...
```

What each part says:

- **Q1.** Dinner (7 to 9 pm) is the problem everywhere: a third of dinner orders are late in Islamabad and Lahore, and **45% in Karachi**. Outside dinner, Karachi is still about 4 to 6 points worse than the other cities. The chi-square test confirms the city difference is not chance, but the size is what matters.
- **Q2.** Karachi's gap remains **within every distance band** (for example 26% against 16 to 18% for 2 to 5 km trips). So longer trips do not explain it. Something about Karachi itself, such as traffic or restaurant preparation, adds time. Beyond 5 km, every city is late more than half the time, which is a separate problem: the delivery radius may be too large.
- **Q3.** The sample ratio is fine (p = 0.85). Smart dispatch cut delivery time by **2.3 minutes (95% CI 2.0 to 2.5)** and the late rate from 24% to 19%. That is far above the 1-minute threshold. Cancellations did not get worse: the change is between -0.9 and +0.2 points, so a rise of more than 0.2 points is unlikely. Ratings improved slightly. Because our generated data is known to contain a true saving of 2.5 minutes, we can see that the method worked: the true value is just inside the interval.
- **Q4.** Holt-Winters beats the seasonal naive baseline (19 against 34 orders a day of error), so its forecast is usable: about 700 orders on weekdays and 880 to 890 on Saturdays and Sundays for the next two weeks.

One caveat belongs in the memo: smart dispatch was randomised **per order**, and the two groups shared the same riders. Section 10.21 explained that this kind of interference can make the measured gain larger than the gain at full rollout. A short switchback test (whole cities switched by the hour) during the rollout would confirm the size.

### Step 4: the memo

```text
To: Operations lead, Product lead          Data: orders 1 Jan - 31 Mar 2026
Subject: Late deliveries and smart dispatch

1. Recommendation
   Roll out smart dispatch in all three cities, with a two-week switchback
   check. Add rider incentives for Karachi dinner shifts (7-9 pm).

2. Evidence
   - Dinner is the late hour everywhere; Karachi dinner is worst:
     45% of orders over 45 min (Lahore 36%, Islamabad 33%).
   - Karachi is slower at every trip distance, so distance is not the cause.
   - Smart dispatch (March A/B test, 22,800 orders): -2.3 min per order
     (95% CI -2.0 to -2.5), late rate 24% -> 19%. No rise in cancellations.

3. Planning
   Expect about 700 orders per weekday and 880-890 per weekend day over
   the next two weeks (forecast error about 3% in backtests).

4. Caveats
   Test ran in March only. Orders shared riders across groups, so the
   true gain at full rollout may be smaller; the switchback will confirm.
   Trips over 5 km are late more than half the time in every city:
   worth a separate look at the delivery radius.

Method, code and charts: reports/ and src/analysis.py in the analysis repo.
```

The two charts that go with it: the late-rate heat map of city by hour (it shows the dinner band and Karachi at a glance), and a line chart of daily average delivery time by variant through March, with the gap between the lines labelled "2.3 minutes".

> **Key idea:** The whole analysis follows the workflow from section 10.2: a written question with a decision and threshold, reproducible cleaning, exploration, a fair comparison (distance bands), a properly checked experiment, a forecast tested against a baseline, and a one-page answer that starts with the recommendation and admits its limits.

## Data science cheat sheet

| Task | pandas | Polars | DuckDB SQL |
|---|---|---|---|
| Read | `pd.read_parquet(p)` | `pl.scan_parquet(p)` | `FROM 'file.parquet'` |
| Filter | `df[df["x"] > 1]`, `df.query("x > 1")` | `.filter(pl.col("x") > 1)` | `WHERE x > 1` |
| New column | `df.assign(y=lambda d: d.x * 2)` | `.with_columns((pl.col("x") * 2).alias("y"))` | `SELECT *, x * 2 AS y` |
| Group | `df.groupby("k").agg(n=("x", "size"))` | `.group_by("k").agg(pl.len())` | `GROUP BY k` |
| Per-row group value | `groupby("k")["x"].transform("mean")` | `pl.col("x").mean().over("k")` | `avg(x) OVER (PARTITION BY k)` |
| Join | `a.merge(b, on="k", validate="many_to_one")` | `a.join(b, on="k")` | `JOIN b USING (k)` |
| Wide table | `pivot_table(index, columns, values)` | `.pivot(...)` | `PIVOT` |
| Time buckets | `resample("D")` | `.group_by_dynamic("t", every="1d")` | `date_trunc('day', t)` |

| Question | Tool |
|---|---|
| Typical value of skewed data | Median, p90, p99 |
| Uncertainty of a mean | `stats.sem` and `stats.t.interval` |
| Uncertainty of anything else | `stats.bootstrap` |
| Two means | `stats.ttest_ind(a, b, equal_var=False)` |
| Two groups, no normality | `stats.mannwhitneyu(a, b)` |
| Two categorical variables | `stats.chi2_contingency(pd.crosstab(a, b))` |
| Two conversion rates | `proportions_ztest`, `confint_proportions_2indep` |
| Sample size for an A/B test | `NormalIndPower().solve_power(...)` |
| Sample ratio check | `stats.chisquare(group_counts)` |
| Monotonic relationship | `stats.spearmanr(x, y)` |
| Forecast with weekly pattern | `ExponentialSmoothing(..., seasonal="add", seasonal_periods=7)` |

> **Remember:** Question first. Raw data is read-only. Restart and run all. Median for skewed data. Validate every merge. Bars start at zero. Effect size with a confidence interval, not just a p-value. Do not peek. Correlation is not causation. Split time series by time. Lead with the answer.

## Chapter summary

- Data science turns data into decisions with programming, statistics and business knowledge. It differs from data engineering (pipelines) and ML engineering (models in production).
- The workflow is question, collect, clean, explore, test, communicate, decide. Write down the decision, metric and threshold first.
- Use one uv project per analysis, keep raw data read-only, move reusable code into modules, strip notebook outputs, and trust only notebooks that run top to bottom.
- pandas aligns data by its index. Select with `loc` (labels) and `iloc` (positions), filter with boolean masks, and assign in one `loc` step because of Copy-on-Write.
- Clean in functions: drop duplicates, turn sentinels into missing values, treat missing values by their reason, normalise text, use categories and make time zones explicit.
- `groupby` with named aggregation, `transform` and `filter` covers most analysis. Validate every `merge`. Move between long and wide shapes with `pivot_table` and `melt`.
- Write pandas as method chains and vectorise instead of looping. Use Polars for big data and lazy query plans, and DuckDB for SQL on files and DataFrames.
- Store analytical data as Parquet: typed, compressed and columnar. Use CSV only at the edges and read ids as text.
- Matplotlib gives control, Seaborn gives statistical plots in one line, and Plotly gives interactive charts. Choose the chart from the question and avoid misleading designs.
- Report the median and percentiles for skewed data. Know the normal, binomial and Poisson distributions and check them against the data.
- Biased samples stay biased however big they are. The central limit theorem makes averages roughly normal with a standard error of σ/√n.
- Confidence intervals describe uncertainty. Hypothesis tests ask how surprising the data would be under the null. A p-value is not the probability that the null is true, and not the effect size.
- A/B tests need a primary metric, guardrails, a sample size, a fixed duration, a sample ratio check and an interval for the lift. Peeking and interference are the classic traps.
- Correlation is not causation. Confounders cause Simpson's paradox. Randomised experiments are the cleanest proof.
- For time series, resample, roll, separate trend and seasonality, beat the seasonal naive baseline, and test on the future.
- Streamlit turns a script into a dashboard. A good memo leads with the recommendation, the number and its uncertainty.

## Key terms

| Term | Simple meaning |
|---|---|
| Data science | Using data, programming and statistics to answer questions and support decisions |
| Exploratory data analysis (EDA) | Looking at data with summaries and charts before testing ideas |
| Notebook / kernel | A document of code and results / the Python process that runs it and keeps variables |
| DataFrame / Series | A pandas table / one column with an index |
| Index | The row labels pandas uses to align data |
| `loc` / `iloc` | Select by label / select by position |
| Copy-on-Write | pandas 3 behaviour: every selection acts as a copy, so chained assignment never changes data |
| Sentinel value | A fake value such as 999 used to mean "unknown" |
| Categorical | A column type that stores each distinct value once, with optional order |
| Vectorised | Working on a whole column at once in compiled code, not row by row |
| Lazy evaluation | Describing a query first and running it later, so it can be optimised |
| Parquet | A compressed, typed, columnar file format for analysis |
| Median / percentile | The middle value / the value with p% of data below it |
| Standard deviation | How far typical values are from the mean |
| Standard error | How uncertain an estimate such as a mean is; shrinks with √n |
| Normal, binomial, Poisson | Bell curve / successes in n tries / events at a steady rate |
| Central limit theorem | Averages of many values are roughly normal, whatever the data's shape |
| Confidence interval | A range from a method that catches the true value, say, 95% of the time |
| Bootstrap | Estimating uncertainty by resampling the data with replacement |
| Null hypothesis | The "nothing is going on" explanation a test tries to reject |
| p-value | How likely data at least this extreme would be if the null were true |
| Type I / Type II error | False positive / false negative |
| Power | The chance a test detects an effect that really exists |
| A/B test | A randomised experiment comparing a control and a treatment |
| Guardrail metric | A metric that must not get worse when the primary metric improves |
| Minimum detectable effect | The smallest effect an experiment is sized to detect |
| Sample ratio mismatch | Group sizes that differ from the planned split, a sign of a bug |
| Peeking | Checking results repeatedly and stopping early, which inflates false positives |
| Confounder | A third variable that affects both the "cause" and the "effect" |
| Simpson's paradox | A trend inside every group that reverses when the groups are combined |
| Resample / rolling window | Fixed time buckets / a sliding window along the series |
| Seasonality | A pattern that repeats at a fixed period, such as every week |

## Exercises

1. Run `make_data.py` and `clean.py`. Then write five `assert` lines that state facts about the clean data (unique ids, positive prices, three cities, dates in range, no 999 values) and make one fail on purpose.
2. Using only `loc`, list the 10 most expensive Karachi orders that were late, with their restaurant and delivery time. Then do the same with `query`.
3. Build a per-restaurant table with orders, median delivery time, p90 delivery time, late rate and rating rate (share of orders with a rating). Keep only restaurants with at least 900 orders and sort by p90.
4. Use `transform` to add each order's difference from its restaurant's median delivery time. Which restaurants have the most orders more than 15 minutes slower than their own median?
5. Rewrite your answer to exercise 3 in Polars (lazy, from the raw CSV, with cleaning in the query) and in DuckDB SQL. Compare the three versions for readability and run time.
6. Write the clean orders to CSV, JSON Lines and Parquet. Compare file sizes and read times, and check which formats keep the time zone and categories.
7. Make a small-multiples figure with Matplotlib: one histogram of delivery time per cuisine, on a shared x-axis, each with the median in the title. Then make an interactive Plotly version.
8. Draw a deliberately misleading bar chart of late rate by city (y-axis from 0.18 to 0.27) next to an honest one. Write one sentence on how each would be read.
9. Simulate the central limit theorem with `orders["total_pkr"]` as the population, for sample sizes 5, 30 and 200, and compare the standard deviation of the sample means with σ/√n.
10. Compute a 95% bootstrap confidence interval for the p90 delivery time in Karachi from a sample of 300 orders. Repeat with 3,000 orders and explain the change.
11. Test whether weekend orders are slower than weekday orders with Welch's t-test and with Mann-Whitney. Report the difference with a confidence interval and say whether it is practically significant.
12. Plan an A/B test for a new "free delivery over Rs 1,500" banner: choose the unit, primary and guardrail metrics, MDE, sample size per group and duration, and describe how you would check for a sample ratio mismatch.
13. Run the peeking simulation with checks every day, every week, and only at the end. Then build your own Simpson's paradox example from the orders data, or explain why you could not find one.
14. Extend the Streamlit app with a page for the smart dispatch experiment: a metric card for the delivery-time difference with its confidence interval, and a line chart of daily mean delivery time per variant. Deploy it with Docker behind a password.

## Interview questions

> **Interview:** How would you explain a p-value to a product manager, and what does it not tell you?

I would say: "Suppose the feature did nothing. The p-value is how often we would see a difference at least this big just from random variation in who got which version. A small p-value means our result would be rare if the feature did nothing, so we believe the effect is real." It does not tell you the probability that the feature works, it does not tell you how big or valuable the effect is, and a large p-value does not prove there is no effect, because a small test may simply lack power. That is why I always report the effect size with a confidence interval, for example "conversion up 1.0 points, between 0.3 and 1.7", and compare it with the threshold we agreed before the test.

> **Interview:** Walk me through how you would design and analyse an A/B test for a new checkout button.

First I would agree on the decision and the primary metric, for example checkout conversion, plus guardrails such as payment errors, refunds and page load time. I would choose the user as the randomisation unit and assign users with a stable hash of the user id and experiment name. From the baseline rate and the minimum effect worth detecting, I would calculate the sample size per group for 80% power at α = 0.05 and turn it into a duration in whole weeks. While it runs I would only monitor for bugs and the sample ratio, not the result. At the end I would check the sample ratio with a chi-square test, compare conversion with a two-proportion test and a confidence interval for the difference, check every guardrail, and make the decision against the pre-agreed threshold, treating segment results as ideas for new tests.

> **Interview:** What is peeking, and why is it a problem?

Peeking means looking at the significance of an A/B test repeatedly while it runs and stopping as soon as it crosses p below 0.05. Each look is another chance for random noise to cross the threshold, so the real false positive rate becomes much higher than 5%. In a simulation of A/A tests checked daily for 20 days, about a quarter were declared winners even though nothing differed. The fix is to decide the sample size and duration in advance and analyse once, or to use a sequential testing method that is designed to be checked continuously and adjusts the threshold accordingly.

> **Interview:** When would you use the median instead of the mean?

I would use the median to describe a typical value in skewed data, such as order values, salaries, waiting times or API latency, where a few very large values pull the mean upwards and away from what most people experience. I would still use the mean when I need totals, such as expected revenue from 10,000 orders, and for most standard tests. In practice I report both, with percentiles such as p90 and p99, because the slow tail is often what customers complain about.

> **Interview:** What is the difference between `loc` and `iloc` in pandas, and what is chained assignment?

`loc` selects by labels, the index values and column names, and its slices include the end label. `iloc` selects by integer positions, like a Python list, and its slices exclude the end. Chained assignment is writing something like `df[df["city"] == "Lahore"]["rating"] = 5`, where the first selection produces a new object and the assignment changes that object instead of the original. With Copy-on-Write in pandas 3, this never changes `df`, and pandas warns about it. The correct form is a single step, `df.loc[df["city"] == "Lahore", "rating"] = 5`, or building a new column with `assign`.

> **Interview:** When would you choose Polars or DuckDB over pandas?

I would stay with pandas for small and medium data, interactive exploration, and whenever the next step is a library that expects pandas, such as Seaborn, statsmodels or scikit-learn. When data reaches tens of millions of rows, approaches the machine's memory, or a pipeline runs too slowly, I would use Polars, whose lazy mode reads only the needed columns, pushes filters into the scan and uses all CPU cores. I would use DuckDB when the work is naturally SQL, such as joins and window functions over Parquet or CSV files, or querying a DataFrame with SQL. They interoperate through Arrow, so mixing them in one analysis is easy.

> **Interview:** Explain correlation versus causation with an example, and how you would establish causation.

In a delivery app, customers who leave 5-star ratings order again more often, but that does not prove that good experiences cause loyalty: customers who live close to many restaurants get faster deliveries, rate higher and order more, so distance is a confounder. There could also be reverse causation or plain chance. The cleanest way to establish causation is a randomised experiment, where the only systematic difference between groups is the change. When an experiment is impossible, I would compare like with like, by stratifying or controlling for confounders, or use designs such as difference-in-differences, and I would state the remaining doubts clearly.

> **Interview:** What is Simpson's paradox?

It is when a relationship that holds in every subgroup reverses or disappears when the subgroups are combined, because a confounding variable is distributed unevenly across them. The classic case is Berkeley's 1973 graduate admissions: overall, men were admitted at a higher rate, but department by department women did as well or better, because women applied more to the competitive departments. The lesson is to look at the data within meaningful groups before trusting an overall comparison, and to ask which variable might be driving both group membership and the outcome.

> **Interview:** How would you forecast daily orders for rider scheduling, and how would you evaluate the forecast?

I would build a daily series with a datetime index, plot it and look for trend and weekly or yearly seasonality, and note special days such as holidays. I would start with baselines: naive, seasonal naive and a moving average, then try exponential smoothing with a weekly seasonal component, and possibly models with holiday and weather features later. I would evaluate by splitting on time, never randomly, training on data up to a cut-off and measuring mean absolute error on the following weeks, repeating for several cut-offs. A model is only useful if it clearly beats the seasonal naive baseline, and for scheduling I would turn the point forecast into a high percentile so that capacity covers most days.

> **Interview:** What is a sample ratio mismatch and what would you do if you found one?

A sample ratio mismatch is when the number of users in each group differs significantly from the planned split, for example 50.8% and 49.2% with hundreds of thousands of users, which a chi-square test flags with a very small p-value. It means the assignment or the logging is broken, for example a redirect that loses some users in one version, a crash on one variant, or bots that only appear in one group, so the groups are no longer comparable. I would not trust or report the result. I would investigate where the users went missing, by platform, browser and time, fix the cause, and rerun the experiment.
