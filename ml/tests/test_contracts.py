from pathlib import Path
import sys
import pytest
from pydantic import ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from masterpilot_ml.contracts import Measurement

def test_unknown_is_distinct_from_zero():
    assert Measurement(source="unknown", value=None).value is None
    assert Measurement(source="measured", value=0).value == 0
    with pytest.raises(ValidationError):
        Measurement(source="unknown", value=0)
    with pytest.raises(ValidationError):
        Measurement(source="measured", value=None)

def test_invalid_measurement():
    with pytest.raises(ValidationError):
        Measurement(source="estimated", value=-1)
