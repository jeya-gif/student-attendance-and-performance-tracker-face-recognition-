from app.services.prediction_service import predict_performance


def test_high_performance_is_not_high_risk():
    result = predict_performance(
        study_hours=8,
        attendance=90,
        internal_marks=85,
        assignments_completed=8,
    )

    assert result["pass_fail"] == "Pass"
    assert result["risk_level"] in {"Low", "Medium"}

