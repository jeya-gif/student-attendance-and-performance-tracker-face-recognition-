from flask import Flask
from .config import Config
from .routes.student import student_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    app.register_blueprint(student_bp)

    return app
