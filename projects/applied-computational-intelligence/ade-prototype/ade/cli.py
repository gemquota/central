from __future__ import annotations
import argparse, json
from pathlib import Path
from .engine import init_workspace, start_task, execute, verify, apply_plan
from .agent import run_loop
from .planner import create_plan
from .provider import ProviderError
from .store import load_task, events_path

def main(argv=None):
    parser=argparse.ArgumentParser(prog="ade",description="ADE Phase 1 execution-loop prototype")
    sub=parser.add_subparsers(dest="action",required=True)
    p_init=sub.add_parser("init"); p_init.add_argument("workspace",type=Path)
    p_run=sub.add_parser("run"); p_run.add_argument("workspace",type=Path); p_run.add_argument("task",type=Path)
    p_plan=sub.add_parser("plan"); p_plan.add_argument("workspace",type=Path)
    p_agent=sub.add_parser("agent"); p_agent.add_argument("workspace",type=Path); p_agent.add_argument("--approve",action="store_true"); p_agent.add_argument("--iterations",type=int,default=3)
    p_apply=sub.add_parser("apply-plan"); p_apply.add_argument("workspace",type=Path); p_apply.add_argument("--approve",action="store_true")
    p_exec=sub.add_parser("exec"); p_exec.add_argument("workspace",type=Path); p_exec.add_argument("command",nargs="+"); p_exec.add_argument("--approve-write",action="store_true"); p_exec.add_argument("--timeout",type=int,default=60)
    p_verify=sub.add_parser("verify"); p_verify.add_argument("workspace",type=Path); p_verify.add_argument("--approve",action="store_true")
    p_status=sub.add_parser("status"); p_status.add_argument("workspace",type=Path)
    p_events=sub.add_parser("events"); p_events.add_argument("workspace",type=Path)
    args=parser.parse_args(argv)
    try:
        if args.action=="init": print(f"Workspace initialized: {init_workspace(args.workspace)}")
        elif args.action=="run": print(json.dumps(start_task(args.workspace,args.task),indent=2))
        elif args.action=="plan": print(json.dumps(create_plan(args.workspace),indent=2))
        elif args.action=="agent": print(json.dumps(run_loop(args.workspace,args.approve,args.iterations),indent=2))
        elif args.action=="apply-plan": print(json.dumps(apply_plan(args.workspace,args.approve),indent=2))
        elif args.action=="exec": print(json.dumps(execute(args.workspace,args.command,args.approve_write,args.timeout),indent=2))
        elif args.action=="verify": print(json.dumps(verify(args.workspace,args.approve),indent=2))
        elif args.action=="status": print(json.dumps(load_task(args.workspace),indent=2))
        elif args.action=="events":
            p=events_path(args.workspace); print(p.read_text() if p.exists() else "(no events)")
    except (ValueError,PermissionError,FileNotFoundError,json.JSONDecodeError,ProviderError) as exc:
        parser.error(str(exc))
if __name__=="__main__": main()
