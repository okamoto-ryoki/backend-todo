import express from "express";
import { AppDataSource } from "./datasource";
import cors from 'cors'
import { List } from "./entities/list.entity";
import { In } from "typeorm";
import { Card } from "./entities/card.entity";

const app = express();
const PORT = 8888;

app.use(express.json());
app.use(cors());

const listRepository = AppDataSource.getRepository(List);
const cardRepository = AppDataSource.getRepository(Card);

app.get('/', (req, res) => {
    res.send('Hello World')
});

app.post('/lists', async (req, res) => {
    try {
        const { title } = req.body;

        const maxPositionListArray = await listRepository.find({
            order: { position : 'DESC'},
            take: 1,
        })

        const maxPositionList = maxPositionListArray[0];
        const nextpositionList =
            maxPositionList != null ? maxPositionList.position + 1 : 0;

        const list = await listRepository.save({
            title,
            position: nextpositionList
        });

        res.status(201).json(list)
    } catch (error) {
        console.error('リスト作成:', error)
        res.status(500).json({message:"サーバーエラーが発生しました。"})
    }
})

app.get('/lists', async (req, res) => {
    try {
        const lists = await listRepository.find({
        order: { position : 'ASC'},
        relations: { cards: true }
        });
        res.status(200).json(lists)
    } catch (error) {
        console.error('リスト取得エラー:', error);
        res.status(500).json({ message: 'サーバーエラーが発生しました'})
    }
})

app.delete("/list/:id", async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const existingList = await listRepository.findOne({where: { id }});

        if(existingList == null) {
            res.status(404).json({message: "リストが見つかりません。"})
            return;
        }

        await listRepository.delete(id);

        res.status(200).json({ message: 'リストを削除しました。'})

    }catch (error) {
        console.error("リスト削除エラー:", error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }
});

app.put('/lists', async (req, res) => {
    try {
        const { lists } = req.body;

        const listArray = Array.isArray(lists) ? lists : [lists];

        for await (const list of listArray) {
            await listRepository.save(list);
        }

        const updateLists = await listRepository.findBy({
            id: In(listArray.map((list) => list.id)),
        })

        res.status(200).json(updateLists)
    } catch (error) {
        console.error("リスト更新エラー:", error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }
})

app.post("/cards", async (req, res) => {
    try {
        const {title, listId} = req.body;
        
        const maxpositionCardArray = await cardRepository.find({
            where: { listId },
            order: { position: "DESC" },
            take: 1,
        })
        const maxPositionCard = maxpositionCardArray[0];

        const nextposition = maxPositionCard != null ? maxPositionCard.position + 1 : 0;

        const card = await cardRepository.save({
            title,
            list: { id: listId },
            position: nextposition,
        });

        res.status(201).json(card);
    } catch (error) {
        console.error("リスト更新エラー:", error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }
});

app.get("/cards", async(req, res) => {
    try {
        const cards = await cardRepository.find({
            order: { position: 'ASC' }
        });
        res.status(200).json(cards);
    } catch (error) {
        console.error("カード取得エラー:" , error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }
})

app.delete("/cards/:id", async (req, res) => {
    try {
        const id = parseInt(req.params.id);

        const existingCard = await cardRepository.findOne({
            where: { id },
        });

        if (existingCard == null) {
            res.status(404).json({message: 'カードが見つかりません'});
            return;
        }

        await cardRepository.delete(id);
        res.status(200).json({ message: "カードを削除しました"});

    } catch (error) {
        console.error("カード削除エラー:" , error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }

});

app.put("/cards", async(req, res) => {
    try {
        const { cards } = req.body;

        const cardArray = Array.isArray(cards) ? cards : [cards];

        for await (const card of cardArray) {
            await cardRepository.save(card);
        }

        const updatedCards = await cardRepository.findBy({
            id: In(cardArray.map((card) => card.id))
        });

        res.status(200).json(updatedCards);
    } catch (error) {
        console.error("カード更新エラー:" , error)
        res.status(500).json({message: "サーバーエラーが発生"})
    }
})

AppDataSource.initialize().then(() => {
    console.log("データベースと接続しました。")
    app.listen(PORT, () => {
        console.log(`サーバーがポート${PORT}で起動しました。`)
    })
})