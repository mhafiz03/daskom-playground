import React from 'react';
import { Link } from 'react-router-dom';

interface NavigationButtonProps {
    to: string;
    label: string;
    direction: 'prev' | 'next';
}

const NavigationButton: React.FC<NavigationButtonProps> = ({ to, label, direction }) => {
    const isNext = direction === 'next';

    return (
        <Link to={to}>
            <button className={`flex items-center gap-2 text-lime-600 border border-lime-600 px-8 py-1 rounded-full hover:bg-lime-600/10 transition-colors ${!isNext ? 'flex-row-reverse' : ''}`}>
                {label}
                <svg
                    xmlns='http://www.w3.org/2000/svg'
                    viewBox='0 0 24 24'
                    className={`size-5 fill-lime-600 ${!isNext ? 'rotate-180' : ''}`}>
                    <path
                        fillRule='evenodd'
                        d='M16.72 7.72a.75.75 0 0 1 1.06 0l3.75 3.75a.75.75 0 0 1 0 1.06l-3.75 3.75a.75.75 0 1 1-1.06-1.06l2.47-2.47H3a.75.75 0 0 1 0-1.5h16.19l-2.47-2.47a.75.75 0 0 1 0-1.06Z'
                        clipRule='evenodd'
                    />
                </svg>
            </button>
        </Link>
    );
};

export default NavigationButton;
