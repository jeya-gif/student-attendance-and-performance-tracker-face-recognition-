from collections import Counter
from typing import Dict, Any, List


_prediction_history: List[Dict[str, Any]] = []


def _normalize(value: float, min_value: float, max_value: float) -> float:
    if max_value == min_value:
        return 0.0
    value = max(min_value, min(value, max_value))
    return (value - min_value) / (max_value - min_value)


def predict_performance(
    study_hours: float,
    attendance: float,
    internal_marks: float,
    assignments_completed: float,
) -> Dict[str, Any]:
    """Rule-based scoring model (can be replaced with ML later)."""

    score = (
        0.35 * _normalize(study_hours, 0, 10)
        + 0.30 * _normalize(attendance, 0, 100)
        + 0.25 * _normalize(internal_marks, 0, 100)
        + 0.10 * _normalize(assignments_completed, 0, 7)
    )

    pass_fail = "Pass" if score >= 0.6 else "Fail"

    if score >= 0.8:
        risk_level = "Low"
    elif score >= 0.5:
        risk_level = "Medium"
    else:
        risk_level = "High"

    record = {
        "study_hours": study_hours,
        "attendance": attendance,
        "internal_marks": internal_marks,
        "assignments_completed": assignments_completed,
        "score": round(score, 3),
        "pass_fail": pass_fail,
        "risk_level": risk_level,
    }

    _prediction_history.append(record)
    return record


def get_dashboard_stats() -> Dict[str, Any]:
    total = len(_prediction_history)

    risk_counter = Counter(r["risk_level"] for r in _prediction_history)
    result_counter = Counter(r["pass_fail"] for r in _prediction_history)

    risk_levels = ["Low", "Medium", "High"]
    result_labels = ["Pass", "Fail"]

    risk_counts = {level: int(risk_counter.get(level, 0)) for level in risk_levels}
    result_counts = {
        label: int(result_counter.get(label, 0)) for label in result_labels
    }

    return {
        "total_predictions": total,
        "risk_counts": risk_counts,
        "result_counts": result_counts,
        "recent_predictions": _prediction_history[-20:],
    }

