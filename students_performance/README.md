### Student Performance & Risk Prediction System

A Flask-based web application that predicts **Pass/Fail** and **Risk Level (Low/Medium/High)** based on:

- Study Hours
- Attendance
- Internal Marks
- Assignments Completed

It also provides a dashboard to visualize prediction statistics.

### Features

- Input form for student performance data
- Rule-based prediction engine (easily replaceable by ML model later)
- Dashboard with:
  - Total predictions
  - Distribution of risk levels
  - Pass/Fail distribution
  - Recent prediction table

### Project structure

```text
students_performance/
├── app/
│   ├── __init__.py
│   ├── config.py
│   ├── routes/
│   │   ├── __init__.py
│   │   └── student.py
│   ├── services/
│   │   ├── __init__.py
│   │   └── prediction_service.py
│   ├── templates/
│   │   ├── base.html
│   │   ├── predict.html
│   │   └── dashboard.html
│   └── static/
│       ├── css/
│       │   └── style.css
│       └── js/
│           └── dashboard.js
├── data/
│   └── students_sample.csv
├── models/
│   ├── __init__.py
│   ├── trained/
│   │   └── .gitkeep
│   └── training/
│       └── train_model.py
├── tests/
│   └── test_prediction.py
├── run.py
├── requirements.txt
└── README.md
```

### How to run

1. Create a virtual environment (recommended)

   ```bash
   python -m venv .venv
   .venv\Scripts\activate  # on Windows
   ```

2. Install dependencies

   ```bash
   pip install -r requirements.txt
   ```

3. Run the app

   ```bash
   python run.py
   ```

4. Open `http://127.0.0.1:5000` in your browser.

### Future work

- Replace rule-based logic with a trained ML model saved in `models/trained/`.
- Use `data/students_sample.csv` and `models/training/train_model.py` to train a real model.
