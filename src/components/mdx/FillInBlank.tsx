import React, { useState } from 'react';

interface FillInBlankProps {
    text: string; // Text with blanks represented by ___
    answers: string[];
}

const FillInBlank: React.FC<FillInBlankProps> = ({ text, answers }) => {
    const parts = text.split('___');
    const [inputs, setInputs] = useState<string[]>(new Array(answers.length).fill(''));
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleChange = (index: number, value: string) => {
        const newInputs = [...inputs];
        newInputs[index] = value;
        setInputs(newInputs);
    };

    const handleSubmit = () => {
        setIsSubmitted(true);
    };

    const isCorrect = (index: number) => {
        return inputs[index].trim().toLowerCase() === answers[index].toLowerCase();
    };

    return (
        <div className="my-6 p-6 bg-gray-800 rounded-xl border border-gray-700 shadow-lg">
            <h3 className="text-lg font-semibold text-white mb-4">Fill in the Blanks</h3>
            <div className="leading-loose text-gray-300 text-lg">
                {parts.map((part, index) => (
                    <React.Fragment key={index}>
                        {part}
                        {index < parts.length - 1 && (
                            <span className="inline-block mx-1">
                                <input
                                    type="text"
                                    value={inputs[index]}
                                    onChange={(e) => !isSubmitted && handleChange(index, e.target.value)}
                                    disabled={isSubmitted}
                                    className={`bg-gray-900 border-b-2 px-2 py-1 outline-none transition-colors min-w-[100px] text-center ${isSubmitted
                                            ? isCorrect(index)
                                                ? 'border-green-500 text-green-400'
                                                : 'border-red-500 text-red-400'
                                            : 'border-gray-500 focus:border-blue-500 text-white'
                                        }`}
                                />
                                {isSubmitted && !isCorrect(index) && (
                                    <span className="text-sm text-green-400 ml-1">({answers[index]})</span>
                                )}
                            </span>
                        )}
                    </React.Fragment>
                ))}
            </div>
            {!isSubmitted && (
                <button
                    onClick={handleSubmit}
                    disabled={inputs.some(input => !input.trim())}
                    className="mt-4 px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                    Check Answers
                </button>
            )}
        </div>
    );
};

export default FillInBlank;
