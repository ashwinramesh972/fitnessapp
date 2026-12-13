from models import SetLog, User


def test_demo_seeder_runs_on_current_schema(app):
    from seeders.demo_seeder import seed_demo
    from seeders.food_seeder import seed_foods
    from seeders.plan_seeder import seed_plan

    seed_foods()
    seed_plan()
    seed_demo()

    demo = User.query.filter_by(username="demo").first()
    assert demo is not None
    assert SetLog.query.count() > 0
    assert all(isinstance(s.actual_reps, int) for s in SetLog.query.limit(20))
