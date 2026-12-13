from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("router", "0019_document_error_message")]

    operations = [
        migrations.AddField(
            model_name="guestuser",
            name="preferred_language",
            field=models.CharField(default="en", max_length=5),
        ),
    ]
