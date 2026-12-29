import { _decorator, Component, Node, UITransform } from 'cc';

const { ccclass } = _decorator;

// levelBase 内的设计尺寸。底部留出一排移出牌（牌高 99）和上下间距。
const BOTTOM = 148;
const TOP = 40;
const SIDE = 32;

@ccclass('BugBlasterLevelLayout')
export class BugBlasterLevelLayout extends Component {
    private container: UITransform = null;

    protected onEnable(): void {
        this.container = this.node.parent?.getComponent(UITransform);
        if (!this.container) return;
        this.container.node.on(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.fit();
    }

    protected onDisable(): void {
        this.container?.node.off(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container = null;
    }

    private fit(): void {
        const width = this.container.width - SIDE * 2;
        const height = this.container.height - TOP - BOTTOM;
        if (width <= 0 || height <= 0) return;

        // 预制体尺寸已包含 item 的缩放。只调整整盘，保持牌面比例及遮挡关系。
        const board = this.node.getComponent(UITransform);
        if (!board.width || !board.height) return;
        const scale = Math.min(width / board.width, height / board.height);
        this.node.setScale(scale, scale, 1);
        this.node.setPosition(0, (BOTTOM - TOP) / 2, 0);
    }
}
