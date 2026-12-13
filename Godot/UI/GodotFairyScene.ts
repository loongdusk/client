import "./fgui-globals";
import { Engine, Node, SceneTree } from "godot";

type GodotNode = Node & {
    isInsideTree(): boolean;
    callDeferred(method: string, ...args: unknown[]): void;
};

export abstract class GodotFairyScene extends Node {
    protected groot: GRoot | null = null;
    private active: boolean = false;

    _ready(): void {
        this.active = true;
        if (GRoot.getInstance()) {
            GRoot.cleanup();
        }
        (this as unknown as GodotNode).callDeferred("_deferredInit");
    }

    _exitTree(): void {
        this.active = false;
        this.OnExit();
        this.groot = null;
    }

    _deferredInit(): void {
        if (!this.active) return;

        const self = this as unknown as GodotNode;
        if (!self.isInsideTree()) return;

        const tree = Engine.getMainLoop() as SceneTree;
        if (!GRoot.getInstance()) {
            GRoot.create(tree);
        }

        this.groot = GRoot.getInstance();
        if (!this.groot) return;

        (this as unknown as GodotNode).callDeferred("_deferredContinue");
    }

    _deferredContinue(): void {
        if (!this.active || !this.groot) return;

        this.ContinueInit();
    }

    protected abstract ContinueInit(): void;

    protected OnExit(): void {
    }

    protected getEngineTree(): SceneTree | null {
        return Engine.getMainLoop() as SceneTree;
    }
}
