import { _decorator, Node } from 'cc';
import { Path } from '../../Common/Tea/decorators/tea.decorators';
import GameItem from '../../Common/Tea/UI/GameItem';
import { JapenStudentHomeView } from './view/JapenStudentHomeView';
import { GameMapper } from '../../Common/Tea/UI/GameMapper';
import { SCREEN_TYPE } from '../../Common/Tea/UI/UIPage';
import { JapenStudentWordCardView } from './view/JapenStudentWordCardView';
import { JapenStudentWordListView } from './view/JapenStudentWordListView';
import { JapenStudentChapterListView } from './view/JapenStudentChapterListView';
import { JapenStudentPracticeVIew } from './view/JapenStudentPracticeVIew';
const { ccclass, property } = _decorator;

@ccclass('JapenStudent')
@GameMapper('JapenStudent', 'main', SCREEN_TYPE.PORTRAIT)
export class JapenStudent extends GameItem {
    @Path("quitBtn")
    quitBtn: Node = null;

    onShow(): void {
        // JapenStudentHomeView.resetTo();
        //JapenStudentWordCardView.resetTo();
        //JapenStudentWordListView.resetTo();
        JapenStudentPracticeVIew.resetTo();



    }

    onHide(): void {

    }

    onMount(): void {

    }
}