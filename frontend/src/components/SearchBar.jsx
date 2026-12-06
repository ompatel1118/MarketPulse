import { Input } from './UI'
import Icon from './Icon'
import { classNames } from '../utils/classNames'

export default function SearchBar({ label = 'Search', className = '', ...props }) {
  return (
    <div className={classNames('search-bar', className)}>
      <Icon name="search" />
      <Input aria-label={label} placeholder={label} type="search" {...props} />
    </div>
  )
}
