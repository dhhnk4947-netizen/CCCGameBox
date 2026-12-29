import { _decorator, Component, Node, UITransform, Widget } from 'cc';
import type { BugBlasterGlobalContext } from './BugBlasterGlobalContext';

const { ccclass } = _decorator;

// 托盘上沿距屏底 390，另留出一排移出牌和上下间距。
const TRAY_TOP = 390;
const BOTTOM = 148;
const TOP = 40;
const SIDE = 32;

@ccclass('BugBlasterLevelLayout')
export class BugBlasterLevelLayout extends Component {
    private config: BugBlasterGlobalContext.LevelConfig = null;
    private container: UITransform = null;

    init(level: number, config: BugBlasterGlobalContext.LevelConfig): void {
        if (!config || config.iconIds.length * 3 !== this.node.children.length) {
            throw new Error(`BugBlaster 第${level}关配置与牌数不匹配`);
        }
        // 每五关的第一关是简单关，保序组数上限向下取整。
        const maxRatio = level % 5 === 1 ? 0.5 : 0.3;
        const maxGroups = Math.floor(config.iconIds.length * maxRatio);
        if (!Number.isInteger(config.difficulty) || config.difficulty < 1 || config.difficulty > maxGroups) {
            throw new Error(`BugBlaster 第${level}关难度系数应为 1 到 ${maxGroups} 之间的整数`);
        }
        this.config = config;
    }

    protected onEnable(): void {
        this.container = this.node.parent?.getComponent(UITransform);
        if (!this.container) return;
        this.container.node.on(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container.node.parent?.on(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.fit();
    }

    protected onDisable(): void {
        this.container?.node.off(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container?.node.parent?.off(Node.EventType.SIZE_CHANGED, this.fit, this);
        this.container = null;
    }

    private fit(): void {
        if (!this.container || !this.config) return;
        const board = this.getComponent(UITransform);
        const base = this.container.node.parent.getComponent(UITransform);
        // levelBase 顶对齐，短屏只使用托盘上方的可见区域。
        const top = this.container.getComponent(Widget).top;
        const areaHeight = Math.min(this.container.height, base.height - top - TRAY_TOP);
        const width = Math.min(this.container.width, base.width) - SIDE * 2;
        const height = areaHeight - TOP - BOTTOM;
        if (width <= 0 || height <= 0 || !board.width || !board.height) return;

        // 只对关卡根节点设置绝对缩放，避免重复叠乘。
        const limit = Math.min(width / board.width, height / board.height);
        const scale = Math.min(this.config.scale, Math.floor(limit * 100) / 100);
        if (scale <= 0) return;
        this.node.setScale(scale, scale, 1);
        this.node.setPosition(0, (this.container.height - areaHeight + BOTTOM - TOP) / 2, 0);
    }
}
