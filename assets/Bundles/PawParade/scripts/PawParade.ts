import { _decorator, Button, Label, Node } from 'cc';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import GameItem from '../../Common/Tea/UI/GameItem';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { CartoonTipView } from '../../Common/scripts/view/CartoonTipView';
import { PawParadeGlobalContext } from './PawParadeGlobalContext';
import { PawParadeHomeView } from './view/PawParadeHomeView';
import { PawParadeLevelView } from './view/PawParadeLevelView';
import { PawParadePauseView } from './view/PawParadePauseView';
import { PawParadeResultView } from './view/PawParadeResultView';
import { PawParadeFailView } from './view/PawParadeFailView';
const { ccclass } = _decorator;
const { EventMsg } = PawParadeGlobalContext;

@ccclass('PawParade')
@GameMapper('PawParade', 'main', SCREEN_TYPE.PORTRAIT)
export class PawParade extends GameItem {
    @Path('base')
    base: Node = null;
}
