import React from 'react'

interface ButtonProps {
  children: React.ReactNode
  onClick: React.MouseEventHandler<HTMLButtonElement>
  className?: string
  isActive?: boolean
}

const Button: React.FC<ButtonProps> = ({ children, onClick, className = '', isActive = false }) => {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center w-full space-x-2 p-3 rounded-md text-[13.5px] font-medium
        transition-all duration-150
        focus:outline-none
        ${
          isActive
            ? 'bg-[#2F5D9F] text-white'
            : 'bg-transparent text-[#2B2A28] hover:bg-[#DCE7F5]'
        }
        ${className}
      `}
    >
      {children}
    </button>
  )
}

export default Button