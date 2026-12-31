import { _decorator, Button, Color, instantiate, Label, Node, Size, Sprite, SpriteFrame, UITransform, Vec3 } from 'cc';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { FullView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { PawParadeGlobalContext } from '../PawParadeGlobalContext';
const { ccclass } = _decorator;

interface LevelStyle {
    frame: SpriteFrame;
    icon: SpriteFrame;
    color: Color;
    outlineColor: Color;
    fontSize: number;
    lineHeight: number;
    labelSize: Size;
}

@ccclass('PawParadeLevelView')
@TBundleName("PawParade")
export class PawParadeLevelView extends FullView {
    @Path('backBtn', Button)
    backBtn: Button = null;
    @Path('chapterProgress/progressLabel', Label)
    progressLabel: Label = null;
    @Path('levelMap')
    levelMap: Node = null;
    @Path('levelMap/level06Btn/currentLevelMarker')
    currentMarker: Node = null;
    @Path('pager/previousPageBtn', Button)
    previousBtn: Button = null;
    @Path('pager/nextPageBtn', Button)
    nextBtn: Button = null;
    @Path('pager/pageLabel', Label)
    pageLabel: Label = null;

    private pageIndex = 0;
    private levelButtons: Button[] = [];
    private routePositions: Vec3[] = [];
    private passedStyle: LevelStyle;
    private currentStyle: LevelStyle;
    private lockedStyle: LevelStyle;
    private enabledColor: Color;
    private disabledColor: Color;

    onMount(): void {
        this.backBtn.node.on(Button.EventType.CLICK, this.onClickBackBtn, this);
        this.previousBtn.node.on(Button.EventType.CLICK, () => this.showPage(this.pageIndex - 1), this);
        this.nextBtn.node.on(Button.EventType.CLICK, () => this.showPage(this.pageIndex + 1), this);
        this.enabledColor = this.nextBtn.node.getComponentInChildren(Sprite).color.clone();
        this.disabledColor = this.previousBtn.node.getComponentInChildren(Sprite).color.clone();

        // 首次翻页前从预制体保存三种样式，当前关的标记在九个位置间共用。
        const passed = this.levelMap.getChildByName('level01Btn');
        const current = this.currentMarker.parent;
        this.passedStyle = this.readStyle(passed);
        this.currentStyle = this.readStyle(current);
        this.lockedStyle = this.readStyle(this.levelMap.getChildByName('level07Btn'));
        current.addChild(instantiate(passed.getChildByName('statusBadge')));
        this.levelButtons = this.levelMap.getComponentsInChildren(Button);
        this.routePositions = this.levelButtons.map(button => button.node.position.clone());
        this.levelButtons.forEach((button, index) => {
            button.node.on(Button.EventType.CLICK, () => this.selectLevel(index), this);
        });
    }

    onShow(): void {
        const current = PawParadeGlobalContext.currentLevel();
        const { progress, LEVEL_COUNT } = PawParadeGlobalContext;
        this.progressLabel.string = `${progress.clearedLevels} / ${LEVEL_COUNT}`;
        this.showPage(Math.floor((current - 1) / this.levelButtons.length));
    }

    private readStyle(node: Node): LevelStyle {
        const label = node.getChildByName('levelNumberLabel').getComponent(Label);
        const badge = node.getChildByName('statusBadge');
        return {
            frame: node.getComponent(Sprite).spriteFrame,
            icon: badge ? badge.getChildByName('statusIcon').getComponent(Sprite).spriteFrame : null,
            color: label.color.clone(),
            outlineColor: label.outlineColor.clone(),
            fontSize: label.fontSize,
            lineHeight: label.lineHeight,
            labelSize: label.node.getComponent(UITransform).contentSize.clone(),
        };
    }

    private showPage(index: number): void {
        const { progress, LEVEL_COUNT } = PawParadeGlobalContext;
        const currentLevel = PawParadeGlobalContext.currentLevel();
        const pageSize = this.levelButtons.length;
        const pageCount = Math.ceil(LEVEL_COUNT / pageSize);
        if (index < 0 || index >= pageCount) return;
        this.pageIndex = index;
        this.pageLabel.string = `${index + 1} / ${pageCount}`;
        this.setPageButton(this.previousBtn, index > 0);
        this.setPageButton(this.nextBtn, index + 1 < pageCount);
        this.currentMarker.active = false;
        // 末页只剩三关，沿用整条路线的起点、中点和终点。
        const count = Math.min(pageSize, LEVEL_COUNT - index * pageSize);
        const step = (pageSize - 1) / Math.max(1, count - 1);
        this.levelButtons.forEach((button, slot) => {
            const level = index * pageSize + slot + 1;
            const node = button.node;
            node.active = level <= LEVEL_COUNT;
            if (!node.active) return;
            node.setPosition(this.routePositions[Math.round(slot * step)]);
            button.interactable = level <= currentLevel;
            const style = level <= progress.clearedLevels ? this.passedStyle
                : level === currentLevel ? this.currentStyle : this.lockedStyle;
            node.getComponent(Sprite).spriteFrame = style.frame;
            const label = node.getChildByName('levelNumberLabel').getComponent(Label);
            label.string = String(level);
            label.color = style.color;
            label.outlineColor = style.outlineColor;
            label.fontSize = style.fontSize;
            label.lineHeight = style.lineHeight;
            label.node.getComponent(UITransform).setContentSize(style.labelSize);
            const badge = node.getChildByName('statusBadge');
            badge.active = style !== this.currentStyle;
            if (badge.active) {
                badge.getChildByName('statusIcon').getComponent(Sprite).spriteFrame = style.icon;
            } else {
                this.currentMarker.parent = node;
                this.currentMarker.active = true;
            }
        });
    }

    private setPageButton(button: Button, enabled: boolean): void {
        button.interactable = enabled;
        button.node.getComponentInChildren(Sprite).color = enabled ? this.enabledColor : this.disabledColor;
    }

    private selectLevel(slot: number): void {
        const level = this.pageIndex * this.levelButtons.length + slot + 1;
        if (level > PawParadeGlobalContext.currentLevel()) return;
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.START_GAME, level);
    }

    private onClickBackBtn(): void {
        this.hide();
        this.trigger(PawParadeGlobalContext.EventMsg.GO_HOME);
    }
}
