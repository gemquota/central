import subprocess, pytest
from ade.agent import validate_patch
def repo(p):
 subprocess.run(["git","init"],cwd=p,check=True,capture_output=True)
 subprocess.run(["git","config","user.email","test@example.com"],cwd=p,check=True)
 subprocess.run(["git","config","user.name","Test"],cwd=p,check=True)
 (p/"f.txt").write_text("old\n")
 subprocess.run(["git","add","."],cwd=p,check=True)
 subprocess.run(["git","commit","-m","init"],cwd=p,check=True,capture_output=True)
def test_valid_patch(tmp_path):
 repo(tmp_path); validate_patch("--- a/f.txt\n+++ b/f.txt\n@@ -1 +1 @@\n-old\n+new\n",tmp_path)
def test_path_traversal_rejected(tmp_path):
 repo(tmp_path)
 with pytest.raises(ValueError): validate_patch("--- a/../bad\n+++ b/../bad\n@@ -0,0 +1 @@\n+x\n",tmp_path)
def test_bad_context_rejected(tmp_path):
 repo(tmp_path)
 with pytest.raises(ValueError): validate_patch("--- a/f.txt\n+++ b/f.txt\n@@ -1 +1 @@\n-nope\n+new\n",tmp_path)

def test_symlink_escape_rejected(tmp_path):
    workspace=tmp_path/"workspace"
    workspace.mkdir()
    repo(workspace)
    outside=tmp_path/"outside"
    outside.mkdir()
    (workspace/"link").symlink_to(outside,target_is_directory=True)
    patch="--- /dev/null\n+++ b/link/escape.txt\n@@ -0,0 +1 @@\n+escaped\n"
    with pytest.raises(ValueError,match="symlink"):
        validate_patch(patch,workspace)

def test_quoted_patch_paths_rejected(tmp_path):
    repo(tmp_path)
    patch='--- "a/f.txt"\n+++ "b/f.txt"\n@@ -1 +1 @@\n-old\n+new\n'
    with pytest.raises(ValueError,match="Quoted patch paths"):
        validate_patch(patch,tmp_path)
