from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("raci", "0001_initial"),
    ]

    operations = [
        migrations.AlterUniqueTogether(
            name="raciassignment",
            unique_together={("row", "user", "role")},
        ),
    ]
