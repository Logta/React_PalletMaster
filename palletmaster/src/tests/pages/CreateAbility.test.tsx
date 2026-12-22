import React from 'react';
import ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';

import CreateAbility from '../../pages/CreateAbility';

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

describe('能力値のダイス', () => {
    const roll = (random: number): character => {
        jest.spyOn(Math, 'random').mockReturnValue(random);
        const setCharacter = jest.fn();
        const character = {
            skills: [],
            characterBackground: '',
            abilityValues: {},
            characterInfos: {},
        };
        act(() => {
            ReactDOM.render(
                <CreateAbility
                    character={character as any}
                    setCharacter={setCharacter}
                />,
                container
            );
        });
        click('Dice');
        return setCharacter.mock.calls[0][0];
    };

    test('最小の出目', () => {
        const result = roll(0);
        expect(result.abilityValues).toEqual({
            STR: 3,
            CON: 3,
            POW: 3,
            DEX: 3,
            APP: 3,
            SIZ: 8,
            INT: 8,
            EDU: 6,
        });
        expect(result.characterInfos).toMatchObject({ HP: 6, MP: 3, SAN: 15 });
    });

    test('最大の出目', () => {
        const result = roll(0.999);
        expect(result.abilityValues).toEqual({
            STR: 18,
            CON: 18,
            POW: 18,
            DEX: 18,
            APP: 18,
            SIZ: 18,
            INT: 18,
            EDU: 21,
        });
        expect(result.characterInfos).toMatchObject({
            HP: 18,
            MP: 18,
            SAN: 90,
        });
    });
});
