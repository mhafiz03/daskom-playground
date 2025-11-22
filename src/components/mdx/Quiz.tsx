import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface Question {
    question: string;
    answer: string;
}

interface QuizProps {
    questions: Question[];
}

const wrongIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' className='size-5 fill-red-600'>
        <path fillRule='evenodd' d='M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z' clipRule='evenodd' />
    </svg>
);

const rightIcon = (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' className='size-5 animate-bounce fill-lime-600'>
        <path fillRule='evenodd' d='M19.916 4.626a.75.75 0 0 1 .208 1.04l-9 13.5a.75.75 0 0 1-1.154.114l-6-6a.75.75 0 0 1 1.06-1.06l5.353 5.353 8.493-12.74a.75.75 0 0 1 1.04-.207Z' clipRule='evenodd' />
    </svg>
);

const Quiz: React.FC<QuizProps> = ({ questions }) => {
    const [answers, setAnswers] = useState<string[]>(Array(questions.length).fill(''));
    const [isQuestionsVisible, setQuestionsVisible] = useState(false);
    const [results, setResults] = useState<(boolean | null)[]>(Array(questions.length).fill(null));

    const handleChangeAnswer = (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const newAnswers = [...answers];
        newAnswers[index] = e.target.value;
        setAnswers(newAnswers);

        const newResults = [...results];
        if (e.target.value.trim().toLowerCase() === questions[index].answer.toLowerCase()) {
            newResults[index] = true;
        } else {
            newResults[index] = false;
        }
        setResults(newResults);
    };

    const toggleQuestions = () => {
        setQuestionsVisible(!isQuestionsVisible);
    };

    return (
        <div className="my-8">
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                onClick={toggleQuestions}
                className='flex items-center justify-start bg-lime-600 text-white rounded-full px-4 py-2 gap-2 mb-4 font-medium shadow-md hover:bg-lime-700 transition-colors'
            >
                <svg
                    xmlns='http://www.w3.org/2000/svg'
                    viewBox='0 0 24 24'
                    fill='currentColor'
                    className={isQuestionsVisible ? 'size-5 rotate-90 transition-transform duration-300' : 'size-5 rotate-0 transition-transform duration-300'}
                >
                    <path fillRule='evenodd' d='M16.28 11.47a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 0 1-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 0 1 1.06-1.06l7.5 7.5Z' clipRule='evenodd' />
                </svg>
                <span>Ikuti Kuis</span>
            </motion.button>

            <div className={`transition-all duration-300 overflow-hidden ${isQuestionsVisible ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700">
                    {questions.map((item, index) => (
                        <div key={index} className='mb-6 last:mb-0'>
                            <p className="text-gray-200 mb-2 font-medium">{item.question}</p>
                            <div className='flex items-center gap-3'>
                                <div className="relative flex-1">
                                    <input
                                        type='text'
                                        value={answers[index]}
                                        placeholder='Tulis Jawaban'
                                        onChange={handleChangeAnswer(index)}
                                        className={`w-full bg-transparent border-b-2 py-2 px-1 outline-none transition-colors font-mono ${results[index] === true
                                                ? 'border-lime-500 text-lime-400'
                                                : results[index] === false && answers[index]
                                                    ? 'border-red-500 text-red-400'
                                                    : 'border-gray-600 focus:border-blue-500 text-white'
                                            }`}
                                    />
                                </div>
                                <div className="w-8 flex justify-center">
                                    {results[index] === true && rightIcon}
                                    {results[index] === false && answers[index] && wrongIcon}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Quiz;
