import React from 'react';
import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';

import Making from '../../pages/Making';

let container: HTMLDivElement;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
});

afterEach(() => {
    ReactDOM.unmountComponentAtNode(container);
    container.remove();
    jest.restoreAllMocks();
});

const click = (label: string) => {
    const button = Array.from(container.querySelectorAll('button')).find(
        b => b.textContent === label
    );
    if (button == null) throw new Error(`${label} がありません`);
    act(() => {
        Simulate.click(button);
    });
};

const change = (input: HTMLInputElement, value: number) => {
    act(() => {
        input.value = String(value);
        Simulate.change(input);
    });
    act(() => {
        Simulate.blur(input);
    });
};

describe('キャラクター作成の手順', () => {
    const abilityInput = (id: string) =>
        container.querySelector(`input#${id}`) as HTMLInputElement;

    // PC用の一覧にある回避の行
    const dodgeRow = () => {
        const row = Array.from(container.querySelectorAll('tr')).find(
            r => r.children[0].textContent === '回避'
        );
        if (row == null) throw new Error('回避の行がありません');
        return row;
    };
    const dodge = () => ({
        value: dodgeRow().children[1].textContent,
        work: (dodgeRow().querySelector('#work') as HTMLInputElement).value,
        interest: (dodgeRow().querySelector('#interest') as HTMLInputElement)
            .value,
    });

    const start = () => {
        const setCharacter = jest.fn();
        act(() => {
            ReactDOM.render(<Making setCharacter={setCharacter} />, container);
        });
        change(abilityInput('con'), 10);
        change(abilityInput('siz'), 11);
        change(abilityInput('dex'), 10);
        change(abilityInput('int'), 10);
        change(abilityInput('edu'), 10);
        click('Next');
        click('Fight');
        change(dodgeRow().querySelector('#work') as HTMLInputElement, 30);
        change(dodgeRow().querySelector('#interest') as HTMLInputElement, 5);
        return setCharacter;
    };

    const finished = (setCharacter: jest.Mock): character => {
        const calls = setCharacter.mock.calls;
        return calls[calls.length - 1][0];
    };

    test('最後まで進めても回避のポイントが残り、HPは切り上げた整数になる', () => {
        const setCharacter = start();
        expect(dodge()).toEqual({ value: '55', work: '30', interest: '5' });
        click('Next');
        click('Finish');

        const result = finished(setCharacter);
        expect(result.characterInfos.HP).toBe(11);
        expect(result.skills.filter(s => s.skillName === '回避')).toEqual([
            {
                skillName: '回避',
                skillValue: 55,
                skillType: '戦闘',
                skillUnique: true,
                skillWorkValue: 30,
                skillInterestValue: 5,
                defaultValue: 20,
            },
        ]);
    });

    test('戻って進め直しても回避のポイントが残る', () => {
        start();
        click('Next');
        click('Back');
        click('Fight');
        expect(dodge()).toEqual({ value: '55', work: '30', interest: '5' });
        click('Back');
        click('Next');
        click('Fight');
        expect(dodge()).toEqual({ value: '55', work: '30', interest: '5' });
    });

    test('DEXを変えると回避の初期値だけが変わる', () => {
        const setCharacter = start();
        click('Back');
        change(abilityInput('dex'), 12);
        click('Next');
        click('Fight');
        expect(dodge()).toEqual({ value: '59', work: '30', interest: '5' });
        click('Next');
        click('Finish');

        expect(
            finished(setCharacter).skills.find(s => s.skillName === '回避')
        ).toMatchObject({
            skillValue: 59,
            defaultValue: 24,
            skillWorkValue: 30,
            skillInterestValue: 5,
        });
    });
});
