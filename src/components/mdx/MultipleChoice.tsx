import React, { useState } from 'react';

interface MultipleChoiceProps {
    question: string;
    options: string[];
    correctAnswer: string;
}

const MultipleChoice: React.FC<MultipleChoiceProps> = ({ question, options, correctAnswer }) => {
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSubmit = () => {
        setIsSubmitted(true);
    };

    const isCorrect = selectedOption === correctAnswer;

    return (
        <div className="my-6 p-6 bg-gray-800 rounded-xl border border-gray-700 shadow-lg">
            <h3 className="text-lg font-semibold text-white mb-4">{question}</h3>
            <div className="space-y-3">
                {options.map((option) => (
                    <label
                        key={option}
                        className={`flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200 border ${isSubmitted
                                ? option === correctAnswer
                                    ? 'bg-green-900/30 border-green-500 text-green-100'
                                    : selectedOption === option
                                        ? 'bg-red-900/30 border-red-500 text-red-100'
                                        : 'bg-gray-700/50 border-gray-600 text-gray-300 opacity-60'
                                : selectedOption === option
                                    ? 'bg-blue-600/20 border-blue-500 text-white'
                                    : 'bg-gray-700/50 border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-gray-500'
                            }`}
                    >
                        <input
                            type="radio"
                            name="question"
                            value={option}
                            checked={selectedOption === option}
                            onChange={() => !isSubmitted && setSelectedOption(option)}
                            disabled={isSubmitted}
                            className="hidden"
                        />
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center mr-3 ${isSubmitted
                                ? option === correctAnswer
                                    ? 'border-green-500 bg-green-500'
                                    : selectedOption === option
                                        ? 'border-red-500 bg-red-500'
                                        : 'border-gray-500'
                                : selectedOption === option
                                    ? 'border-blue-500 bg-blue-500'
                                    : 'border-gray-500'
                            }`}>
                            {(isSubmitted ? (option === correctAnswer || selectedOption === option) : selectedOption === option) && (
                                <div className="w-2 h-2 bg-white rounded-full" />
                            )}
                        </div>
                        <span>{option}</span>
                    </label>
                ))}
            </div>
            {!isSubmitted && (
                <button
                    onClick={handleSubmit}
                    disabled={!selectedOption}
                    className="mt-4 px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                    Submit Answer
                </button>
            )}
            {isSubmitted && (
                <div className={`mt-4 p-3 rounded-lg ${isCorrect ? 'bg-green-900/30 text-green-200' : 'bg-red-900/30 text-red-200'}`}>
                    {isCorrect ? 'Correct! Well done.' : `Incorrect. The correct answer is ${correctAnswer}.`}
                </div>
            )}
        </div>
    );
};

export default MultipleChoice;
