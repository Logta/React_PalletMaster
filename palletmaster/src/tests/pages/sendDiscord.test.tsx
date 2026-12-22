import React from 'react';
import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';

import Ability from '../../pages/Ability';
import SAN from '../../pages/SAN';

const DISCORD_URL = 'https://discord.invalid/webhook';

const abilityValues = {
    STR: 10,
    CON: 11,
    POW: 12,
    DEX: 13,
    APP: 14,
    SIZ: 15,
    INT: 16,
    EDU: 17,
};

const idea = (skillValue: number): skill => ({
    skillName: 'アイデア',
    skillValue,
    skillType: '探索',
    skillUnique: true,
    skillWorkValue: 0,
    skillInterestValue: 0,
    defaultValue: skillValue,
});

describe('Discordへの送信内容', () => {
    const originalFetch = (global as any).fetch;
    let container: HTMLDivElement;
    let fetchMock: jest.Mock;

    beforeEach(() => {
        // 外部へは送信せず、呼び出しの内容だけを記録する
        fetchMock = jest.fn(() =>
            Promise.resolve({
                json: () => Promise.resolve({ ok: true, result: 'dummy' }),
            })
        );
        (global as any).fetch = fetchMock;
        jest.spyOn(console, 'log').mockImplementation(() => undefined);
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(() => {
        ReactDOM.unmountComponentAtNode(container);
        container.remove();
        (global as any).fetch = originalFetch;
        jest.restoreAllMocks();
    });

    const render = (element: React.ReactElement) => {
        act(() => {
            ReactDOM.render(element, container);
        });
    };

    const click = async (label: string) => {
        const button = Array.from(container.querySelectorAll('button')).find(
            b => b.textContent === label
        );
        if (button == null) throw new Error(`${label} がありません`);
        await act(async () => {
            Simulate.click(button);
            await new Promise(resolve => setTimeout(resolve, 0));
        });
    };

    // ダイスAPIへ渡した技能値と、Discordへ送った名前・宛先を送信ごとにまとめる
    const sent = () => {
        const result = [];
        for (let i = 0; i < fetchMock.mock.calls.length; i += 2) {
            const [diceUrl] = fetchMock.mock.calls[i];
            const [url, options] = fetchMock.mock.calls[i + 1];
            const body = JSON.parse(options.body);
            result.push({
                diceValue: diceUrl.split('CCB<=')[1],
                url,
                user: body.username,
                title: body.embeds[0].title,
            });
        }
        return result;
    };

    test('Ability: 初回も項目を変えた2回目も、押した時点の内容を送る', async () => {
        render(
            <Ability
                abilityValues={abilityValues}
                characterName="探索者"
                discordUrl={DISCORD_URL}
            />
        );
        await click('STR');
        await click('Send');
        await click('CON');
        await click('Send');

        const common = { url: DISCORD_URL, user: '探索者' };
        const [first, second] = sent();
        expect(first).toMatchObject({ ...common, diceValue: '50' });
        expect(first.title).toMatch(/^STR/);
        expect(second).toMatchObject({ ...common, diceValue: '55' });
        expect(second.title).toMatch(/^CON/);
    });

    const renderSAN = (san: number, ideaValue: number) =>
        render(
            <SAN
                SAN={san}
                setSAN={() => undefined}
                skills={[idea(ideaValue)]}
                characterName="探索者"
                discordUrl={DISCORD_URL}
            />
        );

    test('SANチェック: 初回も値を変えた2回目も、押した時点の内容を送る', async () => {
        renderSAN(50, 80);
        await click('SAN Check');
        renderSAN(45, 80);
        await click('SAN Check');

        const common = { url: DISCORD_URL, user: '探索者' };
        expect(sent()).toEqual([
            { ...common, diceValue: '50', title: 'SANチェック ダイスロール' },
            { ...common, diceValue: '45', title: 'SANチェック ダイスロール' },
        ]);
    });

    test('アイデア: 初回も値を変えた2回目も、押した時点の内容を送る', async () => {
        renderSAN(50, 80);
        await click('Idea');
        renderSAN(50, 75);
        await click('Idea');

        const common = { url: DISCORD_URL, user: '探索者' };
        expect(sent()).toEqual([
            { ...common, diceValue: '80', title: 'アイデア ダイスロール' },
            { ...common, diceValue: '75', title: 'アイデア ダイスロール' },
        ]);
    });

    test('Discord URLが空なら送信せず、押した時点の内容をダイアログに出す', async () => {
        render(
            <Ability
                abilityValues={abilityValues}
                characterName="探索者"
                discordUrl=""
            />
        );
        await click('CON');
        await click('Send');

        expect(fetchMock).not.toHaveBeenCalled();
        expect(document.body.textContent).toMatch(/技能:CON.* <= 55/);
    });
});
