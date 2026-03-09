from flask import Blueprint, render_template, request, jsonify
from app.services.prediction_service import predict_performance, get_dashboard_stats


student_bp = Blueprint("student", __name__)


@student_bp.route("/", methods=["GET", "POST"])
def predict():
    result = None
    error = None

    if request.method == "POST":
        form = request.form
        try:
            study_hours = float(form.get("study_hours", 0))
            attendance = float(form.get("attendance", 0))
            internal_obtained = float(form.get("internal_obtained", 0))
            internal_total = float(form.get("internal_total", 0))
            assignments_completed = float(form.get("assignments_completed", 0))

            if internal_total <= 0:
                raise ValueError("Internal total must be greater than zero.")

            internal_marks = (internal_obtained / internal_total) * 100.0

            # Clamp values to sensible ranges
            internal_marks = max(0.0, min(internal_marks, 100.0))
            assignments_completed = max(0.0, min(assignments_completed, 7.0))
        except ValueError:
            error = "Please provide valid numeric values for all fields."
        else:
            result = predict_performance(
                study_hours=study_hours,
                attendance=attendance,
                internal_marks=internal_marks,
                assignments_completed=assignments_completed,
            )

    return render_template("predict.html", result=result, error=error)


@student_bp.route("/dashboard", methods=["GET"])
def dashboard():
    stats = get_dashboard_stats()
    return render_template("dashboard.html", stats=stats)


@student_bp.route("/api/dashboard-data", methods=["GET"])
def dashboard_data():
    stats = get_dashboard_stats()
    return jsonify(stats)
