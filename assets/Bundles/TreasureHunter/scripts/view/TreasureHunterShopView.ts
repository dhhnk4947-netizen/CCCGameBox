import { _decorator, EventTouch, Label, Node, Sprite, SpriteFrame } from 'cc';
import { FullView, onShow, TBundleName } from '../../../Common/Tea/UI/UIView';
import TAssetManager from '../../../Common/Tea/Util/TAssetManager';
import { Path } from '../../../Common/Tea/decorators/tea.decorators';
import { TreasureHunterGlobalContext } from '../TreasureHunterGlobalContext';
import { TreasureHunterHomeView } from './TreasureHunterHomeView';
import { VirtureList } from '../../../Common/Tea/components/VirtureList';
const { ccclass } = _decorator;
const MYSTERY_BOX_ID = 20007;

interface ShopProduct {
    id: number;
    price: number;
    purchased: boolean;
}

@ccclass('TreasureHunterShopView')
@TBundleName("TreasureHunter")
export class TreasureHunterShopView extends FullView {
    @Path("next_btn")
    nextBtn: Node = null;
    @Path("back_btn")
    backBtn: Node = null;
    @Path("shop_panel/ScrollView", VirtureList)
    productList: VirtureList = null;
    @Path("shop_panel/ScrollView/view/item")
    productItem: Node = null;
    @Path("shop_panel/coin/label", Label)
    private balanceLabel: Label = null;

    private readonly itemProducts = new WeakMap<Node, ShopProduct>();

    @onShow
    private refreshProducts() {
        const context = this.getInst(TreasureHunterGlobalContext);
        this.refreshBalance();
        const config = context.shopConfig[context.getLevelNumber()];
        const count = this.drawWeighted(config?.countPool ?? [])?.[0] ?? 0;
        let pool = config?.itemPool ?? [];
        const products: ShopProduct[] = [];
        while (products.length < count && pool.length) {
            const entry = this.drawWeighted(pool);
            if (!entry) break;
            const [id, , minPrice, maxPrice] = entry;
            const price = minPrice + Math.floor(Math.random() * (maxPrice - minPrice + 1));
            products.push({ id, price, purchased: false });
            pool = pool.filter(([candidate]) => candidate !== id);
        }

        this.productList.initList(products.length, (index: number, item: Node) => {
            const product = products[index];
            if (!product) return false;
            if (!this.itemProducts.has(item)) {
                item.on(Node.EventType.TOUCH_END, this.onClickProduct, this);
            }
            this.itemProducts.set(item, product);
            this.renderProduct(item, product);
            return true;
        }, this.productItem);
    }

    private refreshBalance() {
        this.balanceLabel.string = String(this.getInst(TreasureHunterGlobalContext).getScore());
    }

    private renderProduct(item: Node, product: ShopProduct) {
        const { id, price, purchased } = product;
        const prop = this.getInst(TreasureHunterGlobalContext).getPropsConfigByKey(String(id));
        const emptyBox = purchased && id === MYSTERY_BOX_ID;
        item.getChildByPath("title/label").getComponent(Label).string = prop.name;
        item.getChildByName("desc").getComponent(Label).string = emptyBox ? "盲盒是空的" : prop.desc;
        item.getChildByPath("coin/label").getComponent(Label).string = purchased ? "已购买" : String(price);

        const icon = item.getChildByName("icon").getComponent(Sprite);
        if (icon.spriteFrame?.name === String(id)) return;
        icon.spriteFrame = null;
        TAssetManager.load(`textures/TreasureHunterShopView/props/${id}/spriteFrame`, "TreasureHunter", SpriteFrame, (err, frame) => {
            if (!err && icon.isValid && this.itemProducts.get(item)?.id === id) {
                icon.spriteFrame = frame as SpriteFrame;
            }
        });
    }

    private onClickProduct(event: EventTouch) {
        const item = event.currentTarget as Node;
        const product = this.itemProducts.get(item);
        if (!product || product.purchased) return;

        const context = this.getInst(TreasureHunterGlobalContext);
        if (context.getScore() < product.price) {
            this.balanceLabel.string = "金币不足";
            this.unschedule(this.refreshBalance);
            this.scheduleOnce(this.refreshBalance, 1);
            return;
        }

        const rewardId = product.id === MYSTERY_BOX_ID ? this.openMysteryBox(context) : product.id;
        product.purchased = true;
        context.removeScore(product.price);
        if (rewardId !== undefined) {
            context.addPropsBykey(String(rewardId), 1);
            product.id = rewardId;
        }
        context.saveProgress();
        this.refreshBalance();
        this.renderProduct(item, product);
    }

    private openMysteryBox(context: TreasureHunterGlobalContext): number | undefined {
        if (Math.random() < 0.4) return undefined;
        const config = context.shopConfig[context.getLevelNumber()];
        const rewards = config.itemPool.filter(([id]) => id !== MYSTERY_BOX_ID);
        return this.drawWeighted(rewards)?.[0];
    }

    private drawWeighted<T extends number[]>(pool: T[]): T | undefined {
        let roll = Math.random() * pool.reduce((total, [, weight]) => total + weight, 0);
        for (const entry of pool) {
            roll -= entry[1];
            if (roll < 0) return entry;
        }
    }

    onMount(): void {
        this.nextBtn.on(Node.EventType.TOUCH_END, this.onClickNextBtn, this);
        this.backBtn.on(Node.EventType.TOUCH_END, this.onClickBackBtn, this);
    }

    onShow(): void {
    }


    onClickNextBtn(e) {
        const context = this.getInst(TreasureHunterGlobalContext);
        context.addLevel();
        context.saveProgress();
        const progress = this.getObj(TreasureHunterGlobalContext.DataKey);
        this.trigger(TreasureHunterGlobalContext.EventMsg.RESTART_GAME, progress);
        this.hide();
    }

    onClickBackBtn(e) {
        TreasureHunterHomeView.resetTo();
    }
}

