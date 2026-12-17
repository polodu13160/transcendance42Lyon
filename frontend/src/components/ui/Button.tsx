

interface props {
    text: string
}


export default function ButtonTest({text}: props) {
    return (
        <button type="button" className="button-primary cursor-pointer rounded-lg px-4 py-2 text-sm font-bold">
            {text}
        </button>
    );
}
