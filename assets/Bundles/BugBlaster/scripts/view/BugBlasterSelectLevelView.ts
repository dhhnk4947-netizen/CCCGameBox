import { _decorator, BlockInputEvents, Button, instantiate, Label, Layout, Node, PageView, UITransform } from 'cc';
import { PopView, TBundleName } from '../../../Common/Tea/UI/UIView';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { BugBlasterGlobalContext } from '../BugBlasterGlobalContext';
const { ccclass } = _decorator;
const LEVEL_COUNT = 100;

@ccclass('BugBlasterSelectLevelView')
@TBundleName("BugBlaster")
export class BugBlasterSelectLevelView extends PopView {
    @Path("panel/PageView", PageView)
    pageView: PageView = null;
    @Path("pageItem")
    pageItem: Node = null;
    @Path("mask")
    mask: Node = null;
    @Path("pageItem/item")
    item: Node = null;
    @Path("panel/pageNum", Label)
    pageNum: Label = null;
    @Path("panel/leftBtn", Button)
    preBtn: Button = null;
    @Path("panel/rightBtn", Button)
    nextBtn: Button = null;

    private readonly levelBackgrounds: Node[] = [];

    onMount(): void {
        this.mask.on(Node.EventType.TOUCH_END, this.hide, this);
        this.preBtn.node.on(Button.EventType.CLICK, () => this.turnPage(-1), this);
        this.nextBtn.node.on(Button.EventType.CLICK, () => this.turnPage(1), this);
        this.pageView.node.on(PageView.EventType.SCROLL_ENDED, this.finishPageTurn, this);
        // 拦住页内空白处的触摸，避免穿透到关闭弹窗的遮罩。
        this.pageView.node.addComponent(BlockInputEvents);
        this.createPages();
        this.pageView.enabled = false;
        this.refreshPage();
    }

    onShow(): void {
        const saved = Number(this.getInt(BugBlasterGlobalContext.DataKey));
        const current = Number.isInteger(saved) && saved >= 1 && saved <= LEVEL_COUNT ? saved : 1;
        this.levelBackgrounds.forEach((bg, index) => {
            const selected = index + 1 === current;
            bg.getChildByName('normal').active = !selected;
            bg.getChildByName('active').active = selected;
        });
    }

    onHide(): void {
        if (this.pageView.enabled) this.finishPageTurn();
    }

    private createPages(): void {
        const grid = this.pageItem.getComponent(Layout);
        const pageSize = this.pageItem.getComponent(UITransform);
        const cell = this.item.getComponent(UITransform);
        const width = pageSize.width - grid.paddingLeft - grid.paddingRight;
        const height = pageSize.height - grid.paddingTop - grid.paddingBottom;
        const columns = Math.floor((width + grid.spacingX) / (cell.width + grid.spacingX));
        const rows = Math.floor((height + grid.spacingY) / (cell.height + grid.spacingY));
        const perPage = Math.max(1, columns * rows);

        for (let start = 0; start < LEVEL_COUNT; start += perPage) {
            const page = instantiate(this.pageItem);
            page.active = true;
            // 复用页模板里的第一个 item，末页不补空位。
            const count = Math.min(perPage, LEVEL_COUNT - start);
            for (let index = 0; index < count; index++) {
                const level = start + index + 1;
                const item = index === 0 ? page.getChildByName('item') : instantiate(this.item);
                if (index > 0) page.addChild(item);
                item.name = `level${level}`;
                this.levelBackgrounds.push(item.getChildByName('bg'));
                item.getChildByName('Label').getComponent(Label).string = String(level);
                item.off(Node.EventType.TOUCH_END);
                item.on(Node.EventType.TOUCH_END, ()=>{
                    this.trigger(BugBlasterGlobalContext.EventMsg.START_GAME, level);
                }, this);
            }
            this.pageView.addPage(page);
        }
    }

    private turnPage(delta: number): void {
        const target = this.pageView.getCurrentPageIndex() + delta;
        if (target < 0 || target >= this.pageView.getPages().length) return;
        const duration = this.pageView.pageTurningSpeed;
        this.pageView.enabled = duration > 0;
        this.pageView.scrollToPage(target, duration);
        this.refreshPage();
    }

    private finishPageTurn(): void {
        this.pageView.enabled = false;
        // 触摸或关闭弹窗可能中断动画，确保停在按钮指定的目标页。
        this.pageView.scrollToPage(this.pageView.getCurrentPageIndex(), 0);
    }

    private refreshPage(): void {
        const index = this.pageView.getCurrentPageIndex();
        const count = this.pageView.getPages().length;
        this.pageNum.string = count ? `第${index + 1}页` : '';
        this.setButtonEnabled(this.preBtn, index > 0);
        this.setButtonEnabled(this.nextBtn, index + 1 < count);
    }

    private setButtonEnabled(button: Button, enabled: boolean): void {
        button.interactable = enabled;
        button.node.getChildByName('normal').active = enabled;
        button.node.getChildByName('grey').active = !enabled;
    }
}
