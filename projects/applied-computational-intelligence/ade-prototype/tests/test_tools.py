import pytest
from ade.tools import classify, run

def test_read_command_allowed():
    assert classify(["pwd"]) == "read"

def test_write_command_requires_approval():
    assert run(["python", "-c", "print('x')"], cwd=__import__("pathlib").Path.cwd())["status"] == "approval_required"

def test_unknown_command_rejected():
    with pytest.raises(PermissionError):
        classify(["rm", "-rf", "."])

def test_git_write_subcommand_rejected():
    with pytest.raises(PermissionError):
        classify(["git", "reset", "--hard"])
